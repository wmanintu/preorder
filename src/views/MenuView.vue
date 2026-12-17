<script setup>
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { onSnapshot, orderBy, query } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'
import { useProfilesStore } from '../stores/profiles'
import { useToastsStore } from '../stores/toasts'
import { useConfirmStore } from '../stores/confirm'
import { useNow } from '../composables/useNow'
import UserAvatar from '../components/UserAvatar.vue'
import LiveBadge from '../components/LiveBadge.vue'
import MenuCreator from '../components/MenuCreator.vue'
import {
  addFriendItem,
  closeMenu,
  openMenuUntil,
  deleteOrder,
  removeItem,
  updateFriendItem,
  inviteLink,
  isMenuOpen,
  itemsCol,
  membersCol,
  menuRef,
  ordersCol,
  removeMember,
  resetInviteCode,
  saveOrder,
  saveTemplate,
  secretRef,
  setPaid,
} from '../services/menus'
import { orderLines, orderTotal } from '../utils/orders'
import { centsToInput, currencySymbol, formatCountdown, formatWhen, formatMoney, pricePlaceholder, priceStep, toCents } from '../utils/format'

const props = defineProps({ id: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const profiles = useProfilesStore()
const toasts = useToastsStore()
const confirmDialog = useConfirmStore()
const now = useNow()

// ---------- Live data ----------
const menu = ref(null)
// Browser tab: the menu's title.
watch(() => menu.value?.title, (title) => title && (document.title = title))
const items = ref([])
const orders = ref([])
const loading = ref(true)
const loadError = ref('')
const unsubs = []

function stopListening() {
  unsubs.splice(0).forEach((unsub) => unsub())
}

function listen(menuId) {
  stopListening()
  loading.value = true
  loadError.value = ''
  const onError = (err) => {
    loading.value = false
    loadError.value =
      err.code === 'permission-denied'
        ? authStore.user
          ? 'This menu is private. Ask the person who made it for an invite link.'
          : 'This menu is private. Sign in, then open the invite link from the person who made it.'
        : err.message
  }
  unsubs.push(
    onSnapshot(
      menuRef(menuId),
      (snap) => {
        menu.value = snap.exists() ? { id: snap.id, ...snap.data() } : null
        if (!snap.exists()) loadError.value = 'This menu does not exist.'
        loading.value = false
      },
      onError,
    ),
    onSnapshot(query(itemsCol(menuId), orderBy('position')), (snap) => {
      items.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    }, onError),
  )
  // Orders (names, what each person ordered) are for signed-in people only.
  if (authStore.user) {
    unsubs.push(
      onSnapshot(ordersCol(menuId), (snap) => {
        orders.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      }, onError),
    )
  }
}

watch(() => props.id, listen, { immediate: true })
onUnmounted(stopListening)

// ---------- Derived state ----------
const uid = computed(() => authStore.user?.uid)
const isOwner = computed(() => menu.value?.ownerId === uid.value)
const ownerName = computed(() => profiles.profiles[menu.value?.ownerId]?.displayName || 'the creator')
const open = computed(() => isMenuOpen(menu.value, now.value))
const msLeft = computed(() => (menu.value?.closesAt ? menu.value.closesAt.toMillis() - now.value : 0))
const itemById = computed(() => Object.fromEntries(items.value.map((it) => [it.id, it])))
const myOrder = computed(() => orders.value.find((o) => o.id === uid.value) || null)

// ---------- My order (editable quantities) ----------
const qty = reactive({})
const dirty = ref(false)
const saving = ref(false)
const orderError = ref('')

function showFlash(message) {
  toasts.push({ title: message, variant: 'success', timeout: 3000, desktop: false })
}

const closingSoon = computed(() => open.value && !!menu.value?.closesAt && msLeft.value < 60 * 60 * 1000)

// Current name from the person's profile, falling back to the name saved on the order.
function nameOf(order) {
  return profiles.profiles[order.id]?.displayName || order.displayName || 'Friend'
}

function resetQty() {
  Object.keys(qty).forEach((k) => delete qty[k])
  Object.assign(qty, myOrder.value?.lines || {})
  note.value = myOrder.value?.note || ''
  noteOpen.value = false
  dirty.value = false
}

// An optional note with the order ("no cilantro", "less spicy").
const note = ref('')
const noteOpen = ref(false) // the note box in the order bar is showing
const noteInput = ref(null)
function setNote(value) {
  note.value = value
  dirty.value = true
}
async function openNote() {
  noteOpen.value = true
  await nextTick()
  noteInput.value?.focus()
}

// Load the saved order into the form, unless the user is in the middle of editing.
watch(myOrder, () => {
  if (!dirty.value) resetQty()
}, { immediate: true })

function setQty(itemId, value) {
  const n = Math.max(0, Math.min(99, Math.floor(Number(value) || 0)))
  qty[itemId] = n
  dirty.value = true
}

// Your total at the menu's current prices (the same sum everyone else sees).
const myTotal = computed(() => items.value.reduce((sum, it) => sum + (qty[it.id] || 0) * it.priceCents, 0))
const myItemCount = computed(() => items.value.reduce((sum, it) => sum + (qty[it.id] || 0), 0))

async function submitOrder() {
  orderError.value = ''
  saving.value = true
  try {
    // Only quantities are saved: totals are always worked out from the menu's prices.
    const lines = {}
    for (const it of items.value) {
      const n = qty[it.id] || 0
      if (n > 0) lines[it.id] = n
    }
    if (!Object.keys(lines).length) {
      if (myOrder.value) await deleteOrder(props.id, uid.value)
      showFlash('Your order was removed.')
    } else {
      const displayName = authStore.user.displayName || authStore.user.email || 'Friend'
      await saveOrder(props.id, uid.value, { lines, note: note.value.trim(), displayName }, !!myOrder.value)
      showFlash('Order saved!')
    }
    noteOpen.value = false
    dirty.value = false
  } catch (err) {
    orderError.value = err.code === 'permission-denied' ? 'Pre-orders are closed.' : err.message
  } finally {
    saving.value = false
  }
}

// Unsaved quantities: ask before leaving the page (in the app), or closing / reloading the tab.
const hasUnsaved = () => dirty.value && !!uid.value && open.value
onBeforeRouteLeave(async () => {
  if (!hasUnsaved()) return true
  return confirmDialog.ask({
    title: 'Leave without saving?',
    body: 'Your changes to this order haven\'t been saved. Friends and the menu creator won\'t see them.',
    confirmText: 'Leave',
    cancelText: 'Stay',
    variant: 'danger',
  })
})
function warnOnUnload(event) {
  if (!hasUnsaved()) return
  event.preventDefault()
  event.returnValue = ''
}
window.addEventListener('beforeunload', warnOnUnload)
onUnmounted(() => window.removeEventListener('beforeunload', warnOnUnload))

// ---------- Everyone's orders ----------
const itemTotals = computed(() => {
  const totals = {}
  for (const o of orders.value) {
    for (const [itemId, n] of orderLines(o, itemById.value)) {
      const item = itemById.value[itemId]
      totals[itemId] ??= { id: itemId, name: item.name, qty: 0, amount: 0 }
      totals[itemId].qty += n
      totals[itemId].amount += n * item.priceCents
    }
  }
  const position = (id) => itemById.value[id]?.position ?? 1e9
  return Object.values(totals)
    .filter((t) => t.qty > 0)
    .sort((a, b) => position(a.id) - position(b.id))
})
const totalQty = computed(() => itemTotals.value.reduce((sum, t) => sum + t.qty, 0))

// Everyone with something in their order (an emptied order isn't shown), A to Z.
const people = computed(() =>
  orders.value.filter((o) => totalOf(o) > 0).sort((a, b) => nameOf(a).localeCompare(nameOf(b))),
)
const totalOf = (order) => orderTotal(order, itemById.value)
const grandTotal = computed(() => orders.value.reduce((sum, o) => sum + totalOf(o), 0))
const paidTotal = computed(() => orders.value.filter((o) => o.paid).reduce((sum, o) => sum + totalOf(o), 0))
const paidPercent = computed(() => (grandTotal.value ? Math.round((paidTotal.value / grandTotal.value) * 100) : 0))

// ---------- Owner actions ----------
const ownerError = ref('')

async function togglePaid(order, event) {
  ownerError.value = ''
  try {
    await setPaid(props.id, order.id, event.target.checked)
  } catch (err) {
    ownerError.value = err.message
    event.target.checked = !event.target.checked
  }
}

async function closeNow() {
  const ok = await confirmDialog.ask({
    title: 'Stop orders now?',
    body: 'Nobody will be able to place or change an order. You can reopen it later.',
    confirmText: 'Stop orders',
    variant: 'danger',
  })
  if (!ok) return
  try {
    await closeMenu(props.id)
  } catch (err) {
    ownerError.value = err.message
  }
}

// Extend the deadline (from the current deadline, or from now if that has passed), or reopen
// a closed menu for a while. null: no deadline.
const MINUTE = 60000
const timeChoices = [
  { label: '30 minutes', ms: 30 * MINUTE },
  { label: '1 hour', ms: 60 * MINUTE },
  { label: '1 day', ms: 24 * 60 * MINUTE },
]
const extendedUntil = (ms) => new Date(Math.max(menu.value?.closesAt?.toMillis() ?? 0, now.value) + ms)
const reopenedUntil = (ms) => new Date(now.value + ms)

async function openUntil(closesAt, message) {
  ownerError.value = ''
  try {
    await openMenuUntil(props.id, closesAt)
    showFlash(message)
  } catch (err) {
    ownerError.value = err.message
  }
}
const extend = (ms) => {
  const until = extendedUntil(ms)
  return openUntil(until, `Open until ${formatWhen(until)}`)
}
const reopen = (ms) => {
  const until = ms ? reopenedUntil(ms) : null
  return openUntil(until, until ? `Reopened until ${formatWhen(until)}` : 'Reopened with no deadline')
}

// ---------- Private menu: invite link and members (owner only) ----------
const inviteCode = ref(null)
const members = ref([])
let stopInvite = []

watch(
  () => (isOwner.value && menu.value?.visibility === 'private' ? props.id : null),
  (menuId) => {
    stopInvite.forEach((unsub) => unsub())
    stopInvite = []
    inviteCode.value = null
    members.value = []
    if (!menuId) return
    stopInvite.push(
      onSnapshot(secretRef(menuId), (snap) => (inviteCode.value = snap.data()?.inviteCode || null), () => {}),
      onSnapshot(membersCol(menuId), (snap) => (members.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}),
    )
  },
  { immediate: true },
)
onUnmounted(() => stopInvite.forEach((unsub) => unsub()))

const link = computed(() => (inviteCode.value ? inviteLink(props.id, inviteCode.value) : ''))
const membersSorted = computed(() =>
  [...members.value].sort((a, b) => memberName(a).localeCompare(memberName(b))),
)

function memberName(member) {
  return profiles.profiles[member.id]?.displayName || 'Friend'
}

// The shopping list as plain text, for pasting into a chat or sending to the shop:
//   Public Lunch
//
//   5× Khao Soi
//   2× Thai Tea (less sweet)
//
//   Total ฿450
// Everyone's notes, for the shopping list (people with something in their order).
const orderNotes = computed(() => people.value.filter((o) => o.note).map((o) => ({ id: o.id, name: nameOf(o), note: o.note })))

const shoppingListText = computed(() => {
  const lines = itemTotals.value.map((t) => {
    const note = itemById.value[t.id]?.description
    return `${t.qty}× ${t.name}${note ? ` (${note})` : ''}`
  })
  const notes = orderNotes.value.length ? ['', 'Notes:', ...orderNotes.value.map((n) => `- ${n.name}: ${n.note}`)] : []
  return [menu.value?.title || 'Shopping list', '', ...lines, ...notes, '', `Total ${formatMoney(grandTotal.value)}`].join('\n')
})
const listCopied = ref(false)
const listCopyError = ref('')
async function copyShoppingList() {
  listCopyError.value = ''
  if (!(await copyText(shoppingListText.value))) {
    listCopyError.value = "Couldn't copy automatically. Select the list and copy it."
    return
  }
  listCopied.value = true
  setTimeout(() => (listCopied.value = false), 2000)
}

// Clipboard, with a fallback for in-app browsers (e.g. inside a chat app) that block it.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const box = document.createElement('textarea')
    box.value = text
    box.setAttribute('readonly', '')
    box.style.position = 'fixed'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    box.remove()
    return ok
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value)
    showFlash('Invite link copied')
  } catch {
    ownerError.value = "Couldn't copy automatically. Select the link and copy it."
  }
}

async function resetLink() {
  const ok = await confirmDialog.ask({
    title: 'Make a new invite link?',
    body: 'The old link will stop working. People who already joined stay in.',
    confirmText: 'New link',
  })
  if (!ok) return
  try {
    await resetInviteCode(props.id)
    showFlash('New invite link ready')
  } catch (err) {
    ownerError.value = err.message
  }
}

async function kick(member) {
  const ok = await confirmDialog.ask({
    title: `Remove ${memberName(member)}?`,
    body: "Their existing order stays, but they won't see this menu anymore unless they use a new invite link.",
    confirmText: 'Remove',
    variant: 'danger',
  })
  if (!ok) return
  try {
    await removeMember(props.id, member.id)
  } catch (err) {
    ownerError.value = err.message
  }
}

async function saveAsTemplate() {
  try {
    await saveTemplate({
      ownerId: uid.value,
      title: menu.value.title,
      description: menu.value.description,
      visibility: menu.value.visibility,
      items: items.value,
    })
    showFlash('Saved as a template. Find it under My menus → Templates.')
  } catch (err) {
    ownerError.value = err.message
  }
}

function duplicate() {
  router.push({ name: 'menu-new', query: { from: props.id } })
}

// ---------- Friends add missing items ----------
// Friends can add an item while the menu is open (unless the creator turned it off),
// and change or remove the items they added. The creator manages everything via Edit.
const canAddItems = computed(() => !!uid.value && open.value && !isOwner.value && menu.value?.friendsCanAddItems !== false)
const loginLink = computed(() => ({ name: 'login', query: { redirect: `/menus/${props.id}` } }))

// ---------- Tabs ----------
// The menu (ordering) is the default view; the rest is one click away.
// Guests only ever see the menu. The tab is kept in the address (?tab=…) so it survives a reload.
const tabs = computed(() => {
  if (!uid.value) return []
  const list = [
    { id: 'menu', label: 'Menu', icon: 'bi-list-ul' },
    { id: 'totals', label: 'Shopping list', icon: 'bi-cart3' },
    { id: 'people', label: 'Orders', icon: 'bi-people' },
  ]
  if (isOwner.value && menu.value?.visibility === 'private') {
    list.push({ id: 'invite', label: 'Invite', icon: 'bi-link-45deg' })
  }
  return list
})
const tab = computed(() => (tabs.value.some((t) => t.id === route.query.tab) ? route.query.tab : 'menu'))
const setTab = (id) => router.replace({ query: id === 'menu' ? {} : { tab: id } })
const hasOwnItems = computed(() => items.value.some((item) => canManageItem(item)))
const canManageItem = (item) => !!uid.value && !!item.addedBy && open.value && !isOwner.value && item.addedBy === uid.value
// People other than me who have this item in their order.
const othersOrdering = (itemId) => orders.value.filter((o) => o.id !== uid.value && (o.lines?.[itemId] || 0) > 0).length

const itemForm = reactive({ open: false, editingId: null, name: '', price: '', description: '', saving: false, error: '' })

function startAddItem() {
  Object.assign(itemForm, { open: true, editingId: null, name: '', price: '', description: '', error: '' })
}
function startEditItem(item) {
  Object.assign(itemForm, {
    open: true,
    editingId: item.id,
    name: item.name,
    price: centsToInput(item.priceCents),
    description: item.description || '',
    error: '',
  })
}
function cancelItemForm() {
  itemForm.open = false
}

async function submitItem() {
  const name = itemForm.name.trim()
  const priceCents = toCents(itemForm.price)
  if (!name) return (itemForm.error = 'Give the item a name.')
  if (name.length > 80) return (itemForm.error = 'Keep the name under 80 characters.')
  if (!Number.isFinite(priceCents) || priceCents < 0) return (itemForm.error = 'Enter a valid price.')
  if (!itemForm.editingId && items.value.some((it) => it.name.trim().toLowerCase() === name.toLowerCase())) {
    return (itemForm.error = `"${name}" is already on the menu.`)
  }
  itemForm.saving = true
  itemForm.error = ''
  try {
    const data = { name, priceCents, description: itemForm.description.trim().slice(0, 300) }
    if (itemForm.editingId) {
      await updateFriendItem(props.id, itemForm.editingId, data)
      showFlash(`Updated ${name}.`)
    } else {
      const position = items.value.reduce((max, it) => Math.max(max, it.position ?? 0), -1) + 1
      await addFriendItem(props.id, uid.value, data, position)
      showFlash(`Added ${name}. Set how many you want, then save your order.`)
    }
    itemForm.open = false
  } catch (err) {
    itemForm.error = err.code === 'permission-denied' ? "This menu isn't taking new items right now." : err.message
  } finally {
    itemForm.saving = false
  }
}

async function removeMyItem(item) {
  const others = othersOrdering(item.id)
  if (others) {
    orderError.value = `${others} ${others === 1 ? 'person has' : 'people have'} ordered ${item.name}, so it can't be removed. You can still change it, or ask ${ownerName.value}.`
    return
  }
  const ok = await confirmDialog.ask({
    title: `Remove ${item.name}?`,
    body: 'It will be taken off the menu for everyone.',
    confirmText: 'Remove',
    variant: 'danger',
  })
  if (!ok) return
  try {
    if (qty[item.id]) setQty(item.id, 0)
    await removeItem(props.id, item.id)
    showFlash(`Removed ${item.name}.`)
  } catch (err) {
    orderError.value = err.message
  }
}
</script>

<template>
  <div class="container py-4" style="max-width: 760px">
    <RouterLink :to="{ name: 'home' }" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> All menus</RouterLink>

    <div v-if="loading" class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    <div v-else-if="loadError" class="alert alert-warning mt-3">{{ loadError }}</div>

    <template v-else-if="menu">
      <!-- Header -->
      <div class="d-flex flex-wrap align-items-start gap-2 my-3">
        <div class="me-auto">
          <h1 class="h3 mb-1">{{ menu.title }}</h1>
          <div v-if="uid" class="mb-2"><MenuCreator :uid="menu.ownerId" :size="24" prefix="Created by" /></div>
          <p v-if="menu.description" class="text-body-secondary mb-1">{{ menu.description }}</p>
          <!-- Status row: badges and text share one center line. -->
          <div class="small d-flex flex-wrap align-items-center gap-1">
            <LiveBadge v-if="open" />
            <span v-if="open && menu.closesAt" class="badge bg-body-secondary text-body border"><i class="bi bi-clock me-1"></i>{{ formatCountdown(msLeft) }}</span>
            <span v-else-if="open" class="icon-inline text-body-secondary px-1" title="No deadline" aria-label="No deadline"><i class="bi bi-infinity"></i></span>
            <span v-if="!open" class="badge text-bg-secondary"><i class="bi bi-hourglass-bottom me-1"></i>Closed</span>
            <span v-if="menu.visibility === 'private'" class="badge bg-dark-subtle text-dark-emphasis border"><i class="bi bi-lock-fill me-1"></i>Private</span>
            <span v-if="open && menu.closesAt" class="text-body-secondary ms-1">Closes {{ formatWhen(menu.closesAt.toDate()) }}</span>
          </div>
        </div>
        <div v-if="isOwner" class="d-flex flex-wrap gap-2">
          <button v-if="open" class="btn btn-sm btn-link link-danger text-decoration-none" @click="closeNow">Stop orders</button>
          <!-- Closed: take orders again, for a while or with no deadline -->
          <div v-else class="dropdown">
            <button class="btn btn-sm btn-link link-success text-decoration-none" data-bs-toggle="dropdown" aria-expanded="false">Reopen</button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><h6 class="dropdown-header">Take orders again for</h6></li>
              <li v-for="c in timeChoices" :key="c.label">
                <button class="dropdown-item d-flex gap-3" @click="reopen(c.ms)">
                  <span class="me-auto">{{ c.label }}</span>
                  <span class="small text-body-secondary">until {{ formatWhen(reopenedUntil(c.ms)) }}</span>
                </button>
              </li>
              <li><button class="dropdown-item" @click="reopen(null)">No deadline</button></li>
            </ul>
          </div>
          <div class="dropdown">
            <button class="btn btn-sm btn-link link-secondary" data-bs-toggle="dropdown" aria-expanded="false" aria-label="More actions" title="More actions">
              <i class="bi bi-three-dots"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end">
              <!-- Open with a deadline: push it back -->
              <template v-if="open && menu.closesAt">
                <li><h6 class="dropdown-header">Extend deadline by</h6></li>
                <li v-for="c in timeChoices" :key="c.label">
                  <button class="dropdown-item d-flex gap-3" @click="extend(c.ms)">
                    <span class="me-auto">{{ c.label }}</span>
                    <span class="small text-body-secondary">until {{ formatWhen(extendedUntil(c.ms)) }}</span>
                  </button>
                </li>
                <li><button class="dropdown-item" @click="openUntil(null, 'Deadline removed')">Remove deadline</button></li>
                <li><hr class="dropdown-divider" /></li>
              </template>
              <li><RouterLink :to="{ name: 'menu-edit', params: { id } }" class="dropdown-item"><i class="bi bi-pencil me-2"></i>Edit menu</RouterLink></li>
              <li><button class="dropdown-item" @click="duplicate"><i class="bi bi-files me-2"></i>Duplicate</button></li>
              <li><button class="dropdown-item" @click="saveAsTemplate"><i class="bi bi-bookmark-plus me-2"></i>Save as template</button></li>
            </ul>
          </div>
        </div>
      </div>

      <div v-if="closingSoon" class="alert alert-warning py-2 d-flex align-items-center gap-2">
        <i class="bi bi-alarm"></i>
        <span>
          <strong>Closing soon:</strong> {{ formatCountdown(msLeft) }}.
          {{ myOrder ? 'Your order is in. Last chance to change it.' : uid ? "You haven't ordered yet." : 'Sign in to order before it closes.' }}
        </span>
      </div>
      <!-- Closed: what came of it, at a glance. -->
      <div v-if="!open && uid" class="alert alert-secondary py-2 d-flex align-items-baseline gap-2">
        <i class="bi bi-check2-all"></i>
        <div class="me-auto">
          <strong class="me-1">Pre-orders are closed.</strong>
          <template v-if="people.length">
            {{ people.length }} {{ people.length === 1 ? 'person' : 'people' }} ordered {{ totalQty }} {{ totalQty === 1 ? 'item' : 'items' }} · {{ formatMoney(grandTotal) }}
          </template>
          <template v-else>Nobody ordered.</template>
          <div v-if="isOwner && people.length" class="small mt-1" :class="paidTotal === grandTotal ? 'text-success-emphasis' : 'text-body-secondary'">
          <i v-if="paidTotal === grandTotal" class="bi bi-check-circle-fill me-1"></i>{{ formatMoney(paidTotal) }} of {{ formatMoney(grandTotal) }} paid
          </div>
        </div>
      </div>
      <div v-if="ownerError" class="alert alert-danger py-2">{{ ownerError }}</div>

      <!-- Tabs (signed in only): the menu first, details one click away. -->
      <ul v-if="tabs.length" class="nav nav-underline flex-nowrap overflow-x-auto text-nowrap border-bottom mb-0" role="tablist">
        <li v-for="t in tabs" :key="t.id" class="nav-item" role="presentation">
          <button
            class="nav-link"
            :class="{ active: tab === t.id }"
            role="tab"
            :aria-selected="tab === t.id"
            @click="setTab(t.id)"
          >
            <i class="bi me-1 d-none d-sm-inline" :class="t.icon"></i>{{ t.label }}
          </button>
        </li>
      </ul>

      <!-- Owner: invite link for a private menu -->
      <section v-if="tab === 'invite'" class="pt-3" role="tabpanel">
        <div>
          <p class="small text-body-secondary mb-2">Only people who open this link can see and order from this menu.</p>
          <div class="input-group">
            <input class="form-control font-monospace small" :value="link || 'Creating link…'" readonly aria-label="Invite link" @focus="$event.target.select()" />
            <button class="btn btn-primary" :disabled="!link" @click="copyLink"><i class="bi bi-clipboard me-1"></i>Copy</button>
            <button class="btn btn-secondary" :disabled="!link" title="Make a new link (the old one stops working)" @click="resetLink">
              <i class="bi bi-arrow-repeat"></i><span class="visually-hidden">New link</span>
            </button>
          </div>
          <div class="mt-3">
            <div class="small fw-semibold mb-1">Members ({{ membersSorted.length }})</div>
            <div v-if="!membersSorted.length" class="small text-body-secondary">Nobody has joined yet.</div>
            <div class="d-flex flex-wrap gap-2">
              <span v-for="m in membersSorted" :key="m.id" class="badge rounded-pill bg-body-secondary text-body border d-inline-flex align-items-center gap-1 py-1 ps-1 pe-2">
                <UserAvatar :uid="m.id" :size="20" />
                <span class="fw-normal">{{ memberName(m) }}</span>
                <button class="btn btn-sm p-0 ms-1 lh-1" :aria-label="`Remove ${memberName(m)}`" @click="kick(m)"><i class="bi bi-x"></i></button>
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Menu: pick quantities and place your order -->
      <section v-if="tab === 'menu'" role="tabpanel">
            <h2 v-if="!uid" class="section-head">Menu</h2>
            <ul class="list-group list-flat">
              <li v-for="item in items" :key="item.id" class="list-group-item d-flex align-items-center gap-3 py-3">
                <div class="me-auto" style="min-width: 0">
                  <div class="fw-semibold">{{ item.name }}</div>
                  <div v-if="item.description" class="small text-body-secondary">{{ item.description }}</div>
                  <div v-if="item.addedBy && uid" class="small mt-1" style="font-size: 0.8rem">
                    <MenuCreator :uid="item.addedBy" :size="16" prefix="Added by" />
                  </div>
                </div>

                <span class="fw-semibold text-nowrap">{{ formatMoney(item.priceCents) }}</span>

                <div v-if="uid && open" class="input-group input-group-sm flex-nowrap flex-shrink-0" style="width: 108px">
                  <button class="btn btn-outline-secondary" :disabled="!open || !qty[item.id]" :aria-label="`Fewer ${item.name}`" @click="setQty(item.id, (qty[item.id] || 0) - 1)">
                    <i class="bi bi-dash"></i>
                  </button>
                  <input
                    class="form-control text-center qty-input"
                    :class="{ 'fw-bold text-primary': qty[item.id] }"
                    type="number"
                    min="0"
                    inputmode="numeric"
                    max="99"
                    :value="qty[item.id] || 0"
                    :disabled="!open"
                    :aria-label="`How many ${item.name}`"
                    @change="setQty(item.id, $event.target.value)"
                  />
                  <button class="btn btn-outline-secondary" :disabled="!open" :aria-label="`More ${item.name}`" @click="setQty(item.id, (qty[item.id] || 0) + 1)">
                    <i class="bi bi-plus"></i>
                  </button>
                </div>
                <div v-else-if="uid" class="text-end flex-shrink-0" style="width: 3.5rem">
                  <span v-if="qty[item.id]" class="badge rounded-pill bg-body-secondary text-body border fs-6 fw-semibold" :aria-label="`You ordered ${qty[item.id]}`">{{ qty[item.id] }}×</span>
                </div>

                <!-- Items you added: edit or remove them here. The slot is kept on every row
                     (when you have added any) so prices and steppers line up. -->
                <div v-if="hasOwnItems" class="dropdown flex-shrink-0" style="width: 2rem">
                  <template v-if="canManageItem(item)">
                  <button class="btn btn-link link-secondary px-1" data-bs-toggle="dropdown" aria-expanded="false" :aria-label="`More for ${item.name}`">
                    <i class="bi bi-three-dots-vertical"></i>
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end">
                    <li><button class="dropdown-item" @click="startEditItem(item)"><i class="bi bi-pencil me-2"></i>Edit</button></li>
                    <li><button class="dropdown-item text-danger" @click="removeMyItem(item)"><i class="bi bi-trash me-2"></i>Remove</button></li>
                  </ul>
                  </template>
                </div>
              </li>
              <li v-if="!items.length" class="list-group-item text-center text-body-secondary py-5 border-0">
                <i class="bi bi-list-ul fs-1 d-block mb-2"></i>This menu has no items yet.
              </li>

              <!-- Friends: add a missing item, or edit one you added -->
              <li v-if="itemForm.open" class="list-group-item pt-3 pb-0" style="border-bottom-width: 0 !important">
                <form novalidate @submit.prevent="submitItem">
                  <div class="fw-semibold mb-2">{{ itemForm.editingId ? 'Edit your item' : 'Add a missing item' }}</div>
                  <div class="d-flex gap-2">
                    <input v-model="itemForm.name" class="form-control" placeholder="Item name" aria-label="Item name" maxlength="80" />
                    <div class="input-group flex-nowrap flex-shrink-0" style="width: 9rem">
                      <span class="input-group-text">{{ currencySymbol }}</span>
                      <input
                        v-model="itemForm.price"
                        type="number"
                        :inputmode="priceStep === '1' ? 'numeric' : 'decimal'"
                        min="0"
                        :step="priceStep"
                        class="form-control text-end no-spin"
                        :placeholder="pricePlaceholder"
                        aria-label="Price"
                      />
                    </div>
                  </div>
                  <input v-model="itemForm.description" class="form-control form-control-sm mt-2" placeholder="Description (optional), e.g. extra spicy" aria-label="Description" maxlength="300" />
                  <div v-if="itemForm.error" class="text-danger small mt-2">{{ itemForm.error }}</div>
                  <div class="d-flex align-items-center gap-2 mt-3">
                    <span class="form-text m-0 me-auto">Everyone will see your name next to it.</span>
                    <button type="button" class="btn btn-sm btn-link link-secondary text-decoration-none" @click="cancelItemForm">Cancel</button>
                    <button type="submit" class="btn btn-sm btn-primary" :disabled="itemForm.saving">
                      {{ itemForm.editingId ? 'Save' : 'Add to menu' }}
                    </button>
                  </div>
                </form>
              </li>
            </ul>
            <button v-if="canAddItems && !itemForm.open" class="btn btn-link text-decoration-none px-0 mt-2" @click="startAddItem">
              <i class="bi bi-plus-circle me-1"></i>Something missing? Add an item
            </button>

            <!-- Bottom bar: stays in view while scrolling a long menu -->
            <div class="sticky-bottom bg-body border-top mt-4 py-3">
              <!-- Signed out: read-only, with a way in. -->
              <div v-if="!uid" class="d-flex flex-wrap align-items-center gap-2">
                <span class="small text-body-secondary me-auto">
                  {{ open ? "Sign in to place an order and see who's ordered." : 'Pre-orders are closed.' }}
                </span>
                <RouterLink v-if="open" :to="loginLink" class="btn btn-primary">
                  <i class="bi bi-box-arrow-in-right me-1"></i>Sign in to order
                </RouterLink>
              </div>

              <template v-else>
                <div v-if="orderError" class="alert alert-danger py-2 small mb-2">{{ orderError }}</div>
                <div v-if="!open && !myOrder" class="small text-body-secondary">You didn't order from this menu.</div>
                <div v-else class="d-flex align-items-center gap-2">
                  <div class="me-auto">
                    <div class="small text-body-secondary">
                      Your order · {{ myItemCount }} item{{ myItemCount === 1 ? '' : 's' }}
                      <span v-if="dirty" class="text-warning-emphasis"> · not saved</span>
                      <span v-else-if="myOrder && open" class="text-success-emphasis"> · <i class="bi bi-check-lg"></i> saved</span>
                    </div>
                    <div class="fs-5 fw-semibold">{{ formatMoney(myTotal) }}</div>
                  </div>
                  <template v-if="open">
                    <button v-if="dirty" class="btn btn-link link-secondary text-decoration-none" @click="resetQty">Undo</button>
                    <button class="btn btn-primary px-4" :disabled="saving || !dirty" @click="submitOrder">
                      <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
                      {{ myOrder ? 'Update order' : 'Place order' }}
                    </button>
                  </template>
                  <span v-else-if="myOrder?.paid" class="badge bg-success-subtle text-success-emphasis border border-success-subtle fs-6"><i class="bi bi-check-lg me-1"></i>Paid</span>
                  <span v-else class="small text-body-secondary">Not paid yet</span>
                </div>

                <!-- Your note: part of your order, next to its total and save button -->
                <template v-if="open && myItemCount > 0">
                  <input
                    v-if="noteOpen"
                    ref="noteInput"
                    class="form-control form-control-sm mt-2"
                    maxlength="200"
                    placeholder="Note, e.g. no cilantro, less spicy"
                    aria-label="Note with your order"
                    :value="note"
                    @input="setNote($event.target.value)"
                    @keydown.enter="!saving && submitOrder()"
                  />
                  <div v-else-if="note" class="small mt-2 d-flex gap-2" style="min-width: 0">
                    <span class="text-body-secondary text-truncate"><i class="bi bi-chat-left-text me-1"></i>{{ note }}</span>
                    <button class="btn btn-link btn-sm p-0 text-decoration-none flex-shrink-0" @click="openNote">Edit</button>
                  </div>
                  <button v-else class="btn btn-link btn-sm p-0 mt-2 text-decoration-none" @click="openNote">
                    <i class="bi bi-plus-circle me-1"></i>Add a note
                  </button>
                </template>
                <div v-else-if="!open && myOrder?.note" class="small text-body-secondary mt-2 text-truncate">
                  <i class="bi bi-chat-left-text me-1"></i>{{ myOrder.note }}
                </div>
              </template>
            </div>
      </section>

      <!-- Shopping list: how many of each item, for placing the real order -->
      <section v-if="tab === 'totals'" role="tabpanel">
            <!-- Summary: same layout as Orders -->
            <div v-if="itemTotals.length" class="py-3 border-bottom d-flex align-items-baseline small">
              <span class="text-body-secondary me-auto">{{ totalQty }} {{ totalQty === 1 ? 'item' : 'items' }} to order</span>
              <span class="fw-semibold">{{ formatMoney(grandTotal) }}</span>
              <button class="btn btn-link btn-sm p-0 ms-3 text-decoration-none align-self-center" @click="copyShoppingList">
                <template v-if="listCopied"><i class="bi bi-check-lg me-1"></i>Copied</template>
                <template v-else><i class="bi bi-clipboard me-1"></i>Copy list</template>
              </button>
            </div>
            <div v-if="listCopyError" class="pt-3">
              <div class="small text-danger mb-2">{{ listCopyError }}</div>
              <textarea class="form-control font-monospace small" rows="6" readonly :value="shoppingListText" aria-label="Shopping list as text" @focus="$event.target.select()"></textarea>
            </div>

            <ul class="list-group list-flat">
              <li v-for="t in itemTotals" :key="t.id" class="list-group-item py-3 d-flex align-items-center gap-3">
                <!-- The count, big and first: this is what you read out when ordering -->
                <span class="badge rounded-pill bg-body-secondary text-body border fs-6 fw-semibold" style="min-width: 3rem">{{ t.qty }}×</span>
                <div class="me-auto" style="min-width: 0">
                  <div class="fw-semibold text-truncate">{{ t.name }}</div>
                  <div v-if="t.qty > 1" class="small text-body-secondary">{{ formatMoney(t.amount / t.qty) }} each</div>
                </div>
                <span class="fw-semibold flex-shrink-0">{{ formatMoney(t.amount) }}</span>
              </li>
              <li v-if="!itemTotals.length" class="list-group-item text-center text-body-secondary py-5 border-0">
                <i class="bi bi-cart3 fs-1 d-block mb-2"></i>No orders yet.
              </li>
            </ul>
            <!-- Notes people added to their orders -->
            <template v-if="orderNotes.length">
              <h2 class="section-head mt-4">Notes</h2>
              <ul class="list-group list-flat">
                <li v-for="n in orderNotes" :key="n.id" class="list-group-item d-flex align-items-center gap-2 py-2">
                  <UserAvatar :uid="n.id" :name="n.name" :size="24" />
                  <span class="small"><span class="fw-semibold">{{ n.name }}:</span> {{ n.note }}</span>
                </li>
              </ul>
            </template>
      </section>

      <!-- Orders: each person's order (and paid ticks for the creator) -->
      <section v-if="tab === 'people'" role="tabpanel">
            <!-- Summary: how many, how much, and (for the creator) how much is paid -->
            <div v-if="people.length" class="py-3 border-bottom">
              <div class="d-flex align-items-baseline small">
                <span class="text-body-secondary me-auto">{{ people.length }} {{ people.length === 1 ? 'person' : 'people' }}</span>
                <span v-if="isOwner" class="text-body-secondary me-2">{{ formatMoney(paidTotal) }} of {{ formatMoney(grandTotal) }} paid</span>
                <span class="fw-semibold">{{ formatMoney(grandTotal) }}</span>
              </div>
              <div
                v-if="isOwner"
                class="progress mt-2"
                role="progressbar"
                style="height: 6px"
                aria-label="Paid so far"
                :aria-valuenow="paidPercent"
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div class="progress-bar bg-success" :style="{ width: `${paidPercent}%` }"></div>
              </div>
            </div>

            <ul class="list-group list-flat">
              <li v-for="o in people" :key="o.id" class="list-group-item py-3 d-flex align-items-start gap-3">
                <UserAvatar :uid="o.id" :name="o.displayName" :size="40" />
                <div class="me-auto" style="min-width: 0">
                  <div class="fw-semibold text-truncate">
                    {{ nameOf(o) }}
                    <span v-if="o.id === uid" class="badge rounded-pill bg-primary-subtle text-primary-emphasis fw-medium ms-1">You</span>
                  </div>
                  <!-- One item per line, counts lined up in their own column -->
                  <ul class="list-unstyled small mt-1 mb-0">
                    <li v-for="[itemId, n] in orderLines(o, itemById)" :key="itemId" class="d-flex gap-2 py-1">
                      <span class="fw-semibold text-body-secondary text-end flex-shrink-0" style="min-width: 1.75rem">{{ n }}×</span>
                      <span>{{ itemById[itemId].name }}</span>
                    </li>
                  </ul>
                  <div v-if="o.note" class="small fst-italic text-body-emphasis mt-1"><i class="bi bi-chat-left-text me-1"></i>{{ o.note }}</div>
                </div>
                <div class="text-end flex-shrink-0">
                  <div class="fw-semibold">{{ formatMoney(totalOf(o)) }}</div>
                  <!-- Creator: tap to mark paid / unpaid -->
                  <template v-if="isOwner">
                    <input
                      :id="`paid-${o.id}`"
                      type="checkbox"
                      class="btn-check"
                      autocomplete="off"
                      :checked="!!o.paid"
                      @change="togglePaid(o, $event)"
                    />
                    <label
                      class="btn btn-sm py-0 px-2 mt-1"
                      :class="o.paid ? 'btn-success' : 'btn-link link-secondary text-decoration-none'"
                      :for="`paid-${o.id}`"
                      :aria-label="`${nameOf(o)} has paid`"
                    >
                      <template v-if="o.paid"><i class="bi bi-check-lg me-1"></i>Paid</template>
                      <template v-else>Mark paid</template>
                    </label>
                  </template>
                  <span v-else-if="o.paid" class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle mt-1">
                    <i class="bi bi-check-lg me-1"></i>Paid
                  </span>
                </div>
              </li>
              <li v-if="!people.length" class="list-group-item text-center text-body-secondary py-5 border-0">
                <i class="bi bi-people fs-1 d-block mb-2"></i>Nobody has ordered yet.
              </li>
            </ul>
      </section>
    </template>
  </div>
</template>
