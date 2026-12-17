import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { deadlineMs, itemsCol, menuRef, orderRef, ordersCol, watchJoinedMenus } from './menus'
import { formatWhen, formatMoney } from '../utils/format'

// "Closing soon" reminders, largest first.
const CLOSING_SOON = [
  { ms: 60 * 60 * 1000, label: '1 hour' },
  { ms: 10 * 60 * 1000, label: '10 minutes' },
]

const menuLink = (id) => ({ name: 'menu', params: { id } })

function itemCount(order) {
  return Object.values(order?.lines || {}).reduce((sum, n) => sum + n, 0)
}

function sameLines(a = {}, b = {}) {
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k])
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

// The menu creator's current display name, for alerts. Read fresh each time (alerts are
// rare) so a rename shows up; falls back to the last name seen, then "The creator".
const lastKnownNames = new Map()
async function creatorName(ownerId) {
  if (!ownerId) return 'The creator'
  try {
    const snap = await getDoc(doc(db, 'users', ownerId))
    const name = snap.exists() ? snap.data().displayName : null
    if (name) lastKnownNames.set(ownerId, name)
  } catch {
    // offline or no access: use what we have
  }
  return lastKnownNames.get(ownerId) || 'The creator'
}

/**
 * Listens to Firestore while the app is open and calls `notify(toast)` for:
 *  - owners: new, changed and cancelled orders on their open menus
 *  - everyone: new public menus, and "closing soon" reminders (public and joined private menus)
 *  - people who ordered: price changes / removed items, deadline changes, early closing
 * The first snapshot of every listener only loads the current state, so nothing
 * old is announced. Your own changes are never announced to you.
 * Returns a function that stops everything.
 */
export function startNotifier(uid, notify) {
  const stops = []
  let stopped = false
  const perMenu = new Map() // key -> [unsubscribe]
  const titles = new Map() // menuId -> title
  const openMenus = new Map() // menuId -> menu data, for open menus I can order from (public or joined)
  const myOrders = new Map() // menuId -> my order (or null)

  /** Show an alert whose text names the menu's creator (looked up first). */
  async function notifyAs(ownerId, build) {
    const who = await creatorName(ownerId)
    if (!stopped) notify(build(who))
  }

  function stopKey(key) {
    perMenu.get(key)?.forEach((unsub) => unsub())
    perMenu.delete(key)
  }

  // ---------- 1. Orders on menus I own ----------
  function watchOrdersOn(menuId) {
    const key = `own:${menuId}`
    if (perMenu.has(key)) return
    let synced = false
    const known = new Map()
    const unsub = onSnapshot(
      ordersCol(menuId),
      { includeMetadataChanges: true },
      (snap) => {
        for (const change of snap.docChanges()) {
          const order = change.doc.data()
          const isOthers = change.doc.id !== uid && !change.doc.metadata.hasPendingWrites
          if (synced && isOthers) {
            const who = order.displayName || 'Someone'
            const title = titles.get(menuId) || 'your menu'
            const summary = plural(itemCount(order), 'item')
            if (change.type === 'added') {
              notify({ title: `New order: ${title}`, body: `${who} ordered ${summary}.`, variant: 'success', to: menuLink(menuId) })
            } else if (change.type === 'modified' && !sameLines(order.lines, known.get(change.doc.id)?.lines)) {
              notify({ title: `Order changed: ${title}`, body: `${who} now has ${summary}.`, variant: 'info', to: menuLink(menuId) })
            } else if (change.type === 'removed') {
              notify({ title: `Order cancelled: ${title}`, body: `${who} removed their order.`, variant: 'warning', to: menuLink(menuId) })
            }
          }
          if (change.type === 'removed') known.delete(change.doc.id)
          else known.set(change.doc.id, order)
        }
        if (!snap.metadata.fromCache) synced = true
      },
      retry,
    )

    // Items a friend added to my menu.
    let itemsSynced = false
    const unsubItems = onSnapshot(
      itemsCol(menuId),
      { includeMetadataChanges: true },
      (snap) => {
        for (const change of snap.docChanges()) {
          const item = change.doc.data()
          if (itemsSynced && change.type === 'added' && item.addedBy && item.addedBy !== uid && !change.doc.metadata.hasPendingWrites) {
            const title = titles.get(menuId) || 'your menu'
            notifyAs(item.addedBy, (who) => ({
              title: `New item: ${title}`,
              body: `${who} added ${item.name} (${formatMoney(item.priceCents)}). You can edit or remove it.`,
              variant: 'info',
              to: menuLink(menuId),
            }))
          }
        }
        if (!snap.metadata.fromCache) itemsSynced = true
      },
      retry,
    )

    function retry() {
      // e.g. the menu was just created and isn't on the server yet: try again shortly.
      stopKey(key)
      setTimeout(() => titles.has(menuId) && !stopped && watchOrdersOn(menuId), 5000)
    }
    perMenu.set(key, [unsub, unsubItems])
  }

  stops.push(
    onSnapshot(
      query(collection(db, 'menus'), where('ownerId', '==', uid), where('status', '==', 'open')),
      // Metadata changes tell us when a menu I just created has reached the server.
      { includeMetadataChanges: true },
      (snap) => {
        for (const change of snap.docChanges()) {
          if (change.type === 'removed') {
            stopKey(`own:${change.doc.id}`)
            titles.delete(change.doc.id)
          } else if (!change.doc.metadata.hasPendingWrites) {
            titles.set(change.doc.id, change.doc.data().title)
            watchOrdersOn(change.doc.id)
          }
        }
      },
      () => {},
    ),
  )

  // ---------- 2. Menus I can order from ----------
  function watchMenuForMe(menuId) {
    const key = `pub:${menuId}`
    if (perMenu.has(key)) return
    let itemsSynced = false
    const items = new Map()

    const unsubItems = onSnapshot(
      itemsCol(menuId),
      { includeMetadataChanges: true },
      (snap) => {
        for (const change of snap.docChanges()) {
          const item = change.doc.data()
          const before = items.get(change.doc.id)
          const inMyOrder = (myOrders.get(menuId)?.lines?.[change.doc.id] || 0) > 0
          if (itemsSynced && inMyOrder) {
            const title = titles.get(menuId) || 'a menu'
            const ownerId = openMenus.get(menuId)?.ownerId
            if (change.type === 'modified' && before && before.priceCents !== item.priceCents) {
              notifyAs(ownerId, (who) => ({
                title: `Price changed: ${title}`,
                body: `${who} changed ${item.name}: ${formatMoney(before.priceCents)} → ${formatMoney(item.priceCents)}. Your total uses the new price.`,
                variant: 'warning',
                to: menuLink(menuId),
              }))
            } else if (change.type === 'removed') {
              notifyAs(ownerId, (who) => ({
                title: `Item removed: ${title}`,
                body: `${who} removed ${item.name} from the menu. Open it to update your order.`,
                variant: 'warning',
                to: menuLink(menuId),
              }))
            }
          }
          if (change.type === 'removed') items.delete(change.doc.id)
          else items.set(change.doc.id, item)
        }
        if (!snap.metadata.fromCache) itemsSynced = true
      },
      retry,
    )

    const unsubMine = onSnapshot(
      orderRef(menuId, uid),
      (snap) => myOrders.set(menuId, snap.exists() ? snap.data() : null),
      retry,
    )

    function retry() {
      stopKey(key)
      setTimeout(() => openMenus.has(menuId) && !stopped && watchMenuForMe(menuId), 5000)
    }

    perMenu.set(key, [unsubItems, unsubMine])
  }

  // Nothing is announced until the list has been confirmed by the server once
  // (an earlier, cache-only result would make existing menus look new).
  let publicSynced = false
  stops.push(
    onSnapshot(
      query(collection(db, 'menus'), where('visibility', '==', 'public'), where('status', '==', 'open')),
      { includeMetadataChanges: true },
      (snap) => {
        for (const change of snap.docChanges()) {
          const menu = { id: change.doc.id, ...change.doc.data() }
          if (change.type === 'removed') {
            // Closed, or switched to private: look at the menu itself to tell which.
            recheck(menu)
          } else {
            menuIsOpen(menu, { announceNew: publicSynced && !change.doc.metadata.hasPendingWrites })
          }
        }
        if (!snap.metadata.fromCache) publicSynced = true
      },
      () => {},
    ),
  )

  // Private menus I joined. Joining isn't announced as "new": I opened the link myself.
  stops.push(
    watchJoinedMenus(uid, (menuId, menu) => {
      if (menu?.status === 'open') menuIsOpen(menu, { announceNew: false })
      else if (menu) menuNotOpen(menu, { closedEarly: true })
      else menuNotOpen({ id: menuId }, { closedEarly: false }) // left, removed or deleted
    }),
  )

  /** A menu I can order from is open (new or updated). */
  function menuIsOpen(menu, { announceNew }) {
    const before = openMenus.get(menu.id)
    openMenus.set(menu.id, menu)
    titles.set(menu.id, menu.title)
    if (menu.ownerId === uid) return

    if (!before) {
      if (announceNew) {
        notifyAs(menu.ownerId, (who) => ({
          title: `New menu: ${menu.title}`,
          body: menu.closesAt
            ? `${who} opened pre-orders until ${formatWhen(menu.closesAt.toDate())}.`
            : `${who} opened pre-orders, no deadline.`,
          variant: 'primary',
          to: menuLink(menu.id),
        }))
      }
      watchMenuForMe(menu.id)
    } else if (myOrders.get(menu.id) && deadlineChanged(before, menu)) {
      notifyAs(menu.ownerId, (who) => ({
        title: `New deadline: ${menu.title}`,
        body: menu.closesAt
          ? `${who} changed the deadline. Pre-orders now close ${formatWhen(menu.closesAt.toDate())}.`
          : `${who} removed the deadline. It stays open until they close it.`,
        variant: 'info',
        to: menuLink(menu.id),
      }))
    }
  }

  function deadlineChanged(before, after) {
    const a = deadlineMs(before)
    const b = deadlineMs(after)
    if (a === null || b === null) return a !== b
    return Math.abs(a - b) >= 60000 // the edit form works in whole minutes; ignore sub-minute differences
  }

  /** A menu stopped being open to me. closedEarly: the owner closed it (vs. I lost access). */
  function menuNotOpen(menu, { closedEarly }) {
    const known = openMenus.get(menu.id)
    if (!known) return
    const full = { ...known, ...menu }
    if (closedEarly && full.ownerId !== uid && myOrders.get(menu.id) && (deadlineMs(full) ?? Infinity) > Date.now()) {
      notifyAs(full.ownerId, (who) => ({
        title: `Closed: ${full.title}`,
        body: `${who} closed pre-orders. Your order is final.`,
        variant: 'secondary',
        to: menuLink(menu.id),
      }))
    }
    openMenus.delete(menu.id)
    myOrders.delete(menu.id)
    stopKey(`pub:${menu.id}`)
  }

  async function recheck(menu) {
    try {
      const snap = await getDoc(menuRef(menu.id))
      if (stopped) return
      const now = snap.exists() ? { id: snap.id, ...snap.data() } : null
      if (now?.status === 'open') menuIsOpen(now, { announceNew: false }) // e.g. became private, I'm a member
      else menuNotOpen(now || menu, { closedEarly: now?.status === 'closed' })
    } catch {
      menuNotOpen(menu, { closedEarly: false }) // became private and I'm not a member
    }
  }

  // ---------- 3. Closing soon ----------
  function checkClosingSoon() {
    const now = Date.now()
    for (const menu of openMenus.values()) {
      if (menu.ownerId === uid || !menu.closesAt) continue // no deadline: nothing to warn about
      const left = menu.closesAt.toMillis() - now
      if (left <= 0) continue
      const reached = CLOSING_SOON.filter((t) => left <= t.ms)
      if (!reached.length) continue
      const tier = reached[reached.length - 1] // the closest one
      const storageKey = (t) => `preorder:soon:${uid}:${menu.id}:${menu.closesAt.toMillis()}:${t.ms}`
      if (localStorage.getItem(storageKey(tier))) continue
      reached.forEach((t) => localStorage.setItem(storageKey(t), '1')) // don't repeat bigger tiers later

      const ordered = !!myOrders.get(menu.id)
      notify({
        title: `Closing in ${tier.label}: ${menu.title}`,
        body: ordered ? 'Your order is in. Last chance to change it.' : "You haven't ordered yet.",
        variant: 'warning',
        to: menuLink(menu.id),
      })
    }
  }
  const firstCheck = setTimeout(checkClosingSoon, 3000) // give my orders time to load
  const interval = setInterval(checkClosingSoon, 30000)

  return function stop() {
    stopped = true
    clearTimeout(firstCheck)
    clearInterval(interval)
    stops.forEach((unsub) => unsub())
    ;[...perMenu.keys()].forEach(stopKey)
  }
}
