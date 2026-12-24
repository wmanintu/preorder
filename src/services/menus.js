import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  deleteField,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase'

export const menuRef = (menuId) => doc(db, 'menus', menuId)
export const itemsCol = (menuId) => collection(db, 'menus', menuId, 'items')
export const ordersCol = (menuId) => collection(db, 'menus', menuId, 'orders')
export const orderRef = (menuId, uid) => doc(db, 'menus', menuId, 'orders', uid)
export const templatesCol = () => collection(db, 'templates')
export const secretRef = (menuId) => doc(db, 'menuSecrets', menuId)
export const membersCol = (menuId) => collection(db, 'menus', menuId, 'members')
export const memberRef = (menuId, uid) => doc(db, 'menus', menuId, 'members', uid)

export function isMenuOpen(menu, now = Date.now()) {
  if (!menu || menu.status !== 'open') return false
  const deadline = deadlineMs(menu)
  return deadline === null || deadline > now
}

/** The closing time in ms, or null when the menu has no deadline (open until the owner closes it). */
export function deadlineMs(menu) {
  return menu?.closesAt ? menu.closesAt.toMillis() : null
}

/** When a closed menu closed, in ms: its deadline if that passed, else when the owner stopped it. */
export function closedMs(menu, now = Date.now()) {
  const deadline = deadlineMs(menu)
  return deadline !== null && deadline <= now ? deadline : (menu?.updatedAt?.toMillis() ?? now)
}

// ---------- Menus ----------

export async function loadMenuWithItems(menuId) {
  const [menuSnap, itemsSnap] = await Promise.all([
    getDoc(menuRef(menuId)),
    getDocs(query(itemsCol(menuId), orderBy('position'))),
  ])
  if (!menuSnap.exists()) return null
  return {
    id: menuSnap.id,
    ...menuSnap.data(),
    items: itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  }
}

/**
 * Creates or updates a menu and its items in one atomic write.
 * items: [{ id?, name, description, priceCents }] in display order.
 */
export async function saveMenu({
  menuId,
  ownerId,
  title,
  description,
  closesAt = null, // Date, or null for no deadline
  visibility = 'public',
  friendsCanAddItems = true,
  items,
  removedItemIds = [],
}) {
  const batch = writeBatch(db)
  const ref = menuId ? menuRef(menuId) : doc(collection(db, 'menus'))

  const data = {
    title,
    description,
    visibility,
    friendsCanAddItems: !!friendsCanAddItems,
    // null = no deadline. Saving with no deadline, or one in the future, (re)opens the menu.
    closesAt: closesAt ? Timestamp.fromDate(closesAt) : null,
    status: !closesAt || closesAt.getTime() > Date.now() ? 'open' : 'closed',
    updatedAt: serverTimestamp(),
  }
  if (!menuId) {
    Object.assign(data, { ownerId, createdAt: serverTimestamp() })
  }
  batch.set(ref, data, { merge: true })

  // Private menus need an invite code. Create one the first time.
  if (visibility === 'private') {
    const hasSecret = menuId ? (await getDoc(secretRef(menuId))).exists() : false
    if (!hasSecret) batch.set(secretRef(ref.id), { ownerId, inviteCode: newInviteCode() })
  }

  items.forEach((item, position) => {
    const itemRef = item.id ? doc(itemsCol(ref.id), item.id) : doc(itemsCol(ref.id))
    // merge: keeps "added by" on items a friend added.
    batch.set(
      itemRef,
      {
        name: item.name,
        description: item.description || '',
        priceCents: item.priceCents,
        position,
      },
      { merge: true },
    )
  })
  removedItemIds.forEach((id) => batch.delete(doc(itemsCol(ref.id), id)))

  await batch.commit()
  return ref.id
}

// ---------- Items added by friends ----------

/** A friend adds a missing item to an open menu. It goes to the end of the list. */
export function addFriendItem(menuId, uid, { name, description = '', priceCents }, position) {
  return setDoc(doc(itemsCol(menuId)), {
    name,
    description,
    priceCents,
    position,
    addedBy: uid,
    addedAt: serverTimestamp(),
  })
}

/** Change an item you added (name, description, price only). */
export function updateFriendItem(menuId, itemId, { name, description = '', priceCents }) {
  return updateDoc(doc(itemsCol(menuId), itemId), { name, description, priceCents })
}

export function removeItem(menuId, itemId) {
  return deleteDoc(doc(itemsCol(menuId), itemId))
}

/** Open a menu (again) until `closesAt` (a Date), or with no deadline (null). Orders are kept. */
export function openMenuUntil(menuId, closesAt) {
  return updateDoc(menuRef(menuId), {
    status: 'open',
    closesAt: closesAt ? Timestamp.fromDate(closesAt) : null,
    updatedAt: serverTimestamp(),
  })
}

export function closeMenu(menuId) {
  return updateDoc(menuRef(menuId), { status: 'closed', updatedAt: serverTimestamp() })
}

// ---------- Private menus: invites and members ----------

/** Random, URL-safe invite code (96 bits). */
export function newInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function inviteLink(menuId, code) {
  return `${window.location.origin}/join/${menuId}?code=${encodeURIComponent(code)}`
}

/** A new code makes old links stop working. People who already joined stay members. */
export function resetInviteCode(menuId) {
  return updateDoc(secretRef(menuId), { inviteCode: newInviteCode() })
}

/** Becomes a member of a private menu. The rules check the code against menuSecrets. */
export async function joinMenu(menuId, uid, inviteCode) {
  const existing = await getDoc(memberRef(menuId, uid))
  if (existing.exists()) return
  await setDoc(memberRef(menuId, uid), { uid, inviteCode, joinedAt: serverTimestamp() })
}

export function removeMember(menuId, uid) {
  return deleteDoc(memberRef(menuId, uid))
}

/**
 * Follows the private menus `uid` has joined. Calls onChange(menuId, menu) whenever one changes,
 * and onChange(menuId, null) when it's gone (left, removed or deleted). Returns a stop function.
 */
export function watchJoinedMenus(uid, onChange) {
  const subs = new Map()
  let stopped = false

  function follow(menuId) {
    subs.set(
      menuId,
      onSnapshot(
        menuRef(menuId),
        (snap) => onChange(menuId, snap.exists() ? { id: snap.id, ...snap.data() } : null),
        () => {
          // Usually: just joined and the server hasn't seen the membership yet. Retry.
          subs.delete(menuId)
          setTimeout(() => !stopped && !subs.has(menuId) && memberIds.has(menuId) && follow(menuId), 3000)
        },
      ),
    )
  }

  let memberIds = new Set()
  const stopMembers = onSnapshot(
    query(collectionGroup(db, 'members'), where('uid', '==', uid)),
    { includeMetadataChanges: true },
    (snap) => {
      // Only count memberships the server has confirmed.
      memberIds = new Set(snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => d.ref.parent.parent.id))
      for (const [menuId, unsub] of subs) {
        if (!memberIds.has(menuId)) {
          unsub()
          subs.delete(menuId)
          onChange(menuId, null)
        }
      }
      for (const menuId of memberIds) if (!subs.has(menuId)) follow(menuId)
    },
    () => {},
  )

  return () => {
    stopped = true
    stopMembers()
    subs.forEach((unsub) => unsub())
    subs.clear()
  }
}

// ---------- Orders ----------

/** One order per person per menu; `exists` says whether to update or create it. */
export function saveOrder(menuId, uid, order, exists) {
  const data = { ...order, updatedAt: serverTimestamp() }
  // An empty note isn't stored (and clears an earlier one).
  if (!data.note) {
    if (exists) data.note = deleteField()
    else delete data.note
  }
  // updateDoc replaces `lines` as a whole (setDoc would wipe the owner's `paid` flag).
  // Orders saved by older versions also carried a total and prices: those are dropped.
  return exists
    ? updateDoc(orderRef(menuId, uid), { ...data, totalCents: deleteField(), priceSnapshot: deleteField() })
    : setDoc(orderRef(menuId, uid), data)
}

export function deleteOrder(menuId, uid) {
  return deleteDoc(orderRef(menuId, uid))
}

export function setPaid(menuId, uid, paid) {
  return updateDoc(orderRef(menuId, uid), { paid })
}

// ---------- Templates ----------

export function saveTemplate({ ownerId, title, description, visibility = 'public', items }) {
  return addDoc(templatesCol(), {
    ownerId,
    title,
    description: description || '',
    visibility,
    items: items.map(({ name, description: d, priceCents }) => ({ name, description: d || '', priceCents })),
    createdAt: serverTimestamp(),
  })
}

export async function getTemplate(templateId) {
  const snap = await getDoc(doc(db, 'templates', templateId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export function deleteTemplate(templateId) {
  return deleteDoc(doc(db, 'templates', templateId))
}
