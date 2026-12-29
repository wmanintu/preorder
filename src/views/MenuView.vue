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
import DeadlineBadge from '../components/DeadlineBadge.vue'
import LiveBadge from '../components/LiveBadge.vue'
import MenuCreator from '../components/MenuCreator.vue'
import QuantityStepper from '../components/QuantityStepper.vue'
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
import { centsToInput, currencySymbol, formatCountdown, formatMoney, formatWhen, pricePlaceholder, priceStep, toCents } from '../utils/format'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  AlarmClock,
  ArrowLeft,
  BookmarkPlus,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Copy,
  Ellipsis,
  Files,
  Link as LinkIcon,
  Lock,
  LogIn,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from '@lucide/vue'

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
  noteInput.value?.$el?.focus()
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
const unpaidCount = computed(() => people.value.filter((o) => !o.paid).length)
const paidPercent = computed(() => (grandTotal.value ? Math.round((paidTotal.value / grandTotal.value) * 100) : 0))

// ---------- Owner actions ----------
const ownerError = ref('')

// The box always shows what's saved, so it goes back by itself if this fails.
async function togglePaid(order, paid) {
  ownerError.value = ''
  try {
    await setPaid(props.id, order.id, paid)
  } catch (err) {
    ownerError.value = err.message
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
    { id: 'menu', label: 'Menu' },
    { id: 'totals', label: 'Shopping list' },
    { id: 'people', label: 'Orders' },
  ]
  if (isOwner.value && menu.value?.visibility === 'private') {
    list.push({ id: 'invite', label: 'Invite' })
  }
  return list
})
const tab = computed(() => (tabs.value.some((t) => t.id === route.query.tab) ? route.query.tab : 'menu'))
const setTab = (id) => router.replace({ query: id === 'menu' ? {} : { tab: id } })
const canManageItem = (item) => !!uid.value && !!item.addedBy && open.value && !isOwner.value && item.addedBy === uid.value
// People other than me who have this item in their order.
const othersOrdering = (itemId) => orders.value.filter((o) => o.id !== uid.value && (o.lines?.[itemId] || 0) > 0).length

const itemForm = reactive({ open: false, editingId: null, name: '', price: '', description: '', saving: false, error: '' })

// The form is at the end of the list: put the cursor in it, which also scrolls it into view.
const itemNameInput = ref(null)
async function focusItemForm() {
  await nextTick()
  itemNameInput.value?.$el?.focus()
}

function startAddItem() {
  Object.assign(itemForm, { open: true, editingId: null, name: '', price: '', description: '', error: '' })
  focusItemForm()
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
// "Edit" is in a dropdown, which gives focus back to its button when it closes: go to the form instead.
function keepItemFormFocus(event) {
  if (!itemForm.open || !itemForm.editingId) return
  event.preventDefault()
  focusItemForm()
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
  <div class="page pb-4 sm:pb-6">
    <!-- Back on the left; the creator's actions on the right. -->
    <div class="band flex items-center justify-between gap-2 py-2">
      <Button as-child variant="ghost" size="sm" class="-ml-3">
        <RouterLink :to="{ name: 'home' }"><ArrowLeft />All menus</RouterLink>
      </Button>
      <div v-if="menu && isOwner" class="flex items-center gap-2">
        <Button v-if="open" variant="outline" size="sm" @click="closeNow">Stop orders</Button>
        <!-- Closed: take orders again, for a while or with no deadline -->
        <DropdownMenu v-else :modal="false">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="sm">Reopen<ChevronDown /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-72">
            <DropdownMenuLabel>Take orders again for</DropdownMenuLabel>
            <DropdownMenuItem v-for="c in timeChoices" :key="c.label" class="justify-between" @select="reopen(c.ms)">
              {{ c.label }}
              <span class="text-xs text-muted-foreground">until {{ formatWhen(reopenedUntil(c.ms)) }}</span>
            </DropdownMenuItem>
            <DropdownMenuItem @select="reopen(null)">No deadline</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu :modal="false">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="icon-sm" aria-label="More actions" title="More actions"><Ellipsis /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-72">
            <!-- Open with a deadline: push it back -->
            <template v-if="open && menu.closesAt">
              <DropdownMenuLabel>Extend deadline by</DropdownMenuLabel>
              <DropdownMenuItem v-for="c in timeChoices" :key="c.label" class="justify-between" @select="extend(c.ms)">
                {{ c.label }}
                <span class="text-xs text-muted-foreground">until {{ formatWhen(extendedUntil(c.ms)) }}</span>
              </DropdownMenuItem>
              <DropdownMenuItem @select="openUntil(null, 'Deadline removed')">Remove deadline</DropdownMenuItem>
              <DropdownMenuSeparator />
            </template>
            <DropdownMenuItem as-child>
              <RouterLink :to="{ name: 'menu-edit', params: { id } }"><Pencil />Edit menu</RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem @select="duplicate"><Files />Duplicate</DropdownMenuItem>
            <DropdownMenuItem @select="saveAsTemplate"><BookmarkPlus />Save as template</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <div v-if="loading" class="mt-3 flex flex-col gap-3" role="status" aria-label="Loading the menu">
      <Skeleton class="h-8 w-2/3" />
      <Skeleton class="h-5 w-2/5" />
      <Skeleton class="mt-4 h-12" />
      <Skeleton class="h-80 rounded-xl" />
    </div>
    <Empty v-else-if="loadError" class="mt-6 border-none">
      <EmptyHeader>
        <EmptyMedia><CircleAlert /></EmptyMedia>
        <EmptyTitle><h1 class="text-xl font-semibold">Can't open this menu</h1></EmptyTitle>
        <EmptyDescription>{{ loadError }}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent v-if="!uid">
        <Button as-child><RouterLink :to="loginLink">Sign in</RouterLink></Button>
      </EmptyContent>
    </Empty>

    <template v-else-if="menu">
      <!-- Header -->
      <header class="band mb-6 flex flex-col gap-3 pt-3 pb-7">
        <h1 class="text-4xl leading-[1.1] font-medium tracking-[-0.03em] sm:text-5xl wrap-break-word">{{ menu.title }}</h1>
        <MenuCreator v-if="uid" :uid="menu.ownerId" :size="22" prefix="Created by" class="text-sm" />
        <p v-if="menu.description" class="max-w-prose wrap-break-word text-muted-foreground">{{ menu.description }}</p>
        <!-- Status row: is it open, and for how long. -->
        <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
          <LiveBadge v-if="open" />
          <DeadlineBadge v-if="open" :menu="menu" :now="now" />
          <Badge v-if="!open" variant="secondary">Closed</Badge>
          <Badge v-if="menu.visibility === 'private'" variant="outline"><Lock />Private</Badge>
          <span v-if="open && menu.closesAt" class="text-muted-foreground">Closes {{ formatWhen(menu.closesAt.toDate()) }}</span>
        </div>
      </header>

      <div class="mb-4 flex flex-col gap-3 empty:hidden">
        <Alert v-if="closingSoon" variant="warning" role="status">
          <AlarmClock />
          <AlertDescription>
            <strong class="font-semibold">Closing soon:</strong> {{ formatCountdown(msLeft) }}.
            {{ myOrder ? 'Your order is in. Last chance to change it.' : uid ? "You haven't ordered yet." : 'Sign in to order before it closes.' }}
          </AlertDescription>
        </Alert>
        <!-- Closed: what came of it, at a glance. -->
        <Alert v-if="!open && uid" variant="muted" role="status">
          <AlertTitle>Pre-orders are closed.</AlertTitle>
          <AlertDescription class="text-muted-foreground">
            <template v-if="people.length">
              {{ people.length }} {{ people.length === 1 ? 'person' : 'people' }} ordered {{ totalQty }} {{ totalQty === 1 ? 'item' : 'items' }}
              for {{ formatMoney(grandTotal) }}.
            </template>
            <template v-else>Nobody ordered.</template>
            <span
              v-if="isOwner && people.length"
              class="flex items-center gap-1.5"
              :class="paidTotal === grandTotal ? 'font-medium text-success' : ''"
            >
              <CircleCheck v-if="paidTotal === grandTotal" class="size-4" />{{ formatMoney(paidTotal) }} of {{ formatMoney(grandTotal) }} paid
            </span>
          </AlertDescription>
        </Alert>
        <Alert v-if="ownerError" variant="destructive">
          <CircleAlert />
          <AlertDescription>{{ ownerError }}</AlertDescription>
        </Alert>
      </div>

      <Tabs :model-value="tab" @update:model-value="setTab">
        <!-- Tabs (signed in only): the menu first, details one click away. -->
        <TabsList v-if="tabs.length">
          <TabsTrigger v-for="t in tabs" :key="t.id" :value="t.id">
            {{ t.label }}
            <span v-if="t.id === 'people' && people.length" class="text-xs opacity-75">{{ people.length }}</span>
          </TabsTrigger>
        </TabsList>

        <!-- Owner: invite link for a private menu -->
        <TabsContent v-if="tab === 'invite'" value="invite">
          <p class="mb-3 text-sm text-muted-foreground">Only people who open this link can see and order from this menu.</p>
          <div class="flex flex-col gap-2 sm:flex-row">
            <Input :model-value="link || 'Creating link…'" readonly aria-label="Invite link" class="sm:flex-1" @focus="$event.target.select()" />
            <div class="flex gap-2">
              <Button class="flex-1" :disabled="!link" @click="copyLink"><LinkIcon />Copy link</Button>
              <Button variant="outline" :disabled="!link" title="Make a new link (the old one stops working)" @click="resetLink">
                <RefreshCw />New link
              </Button>
            </div>
          </div>
          <h2 class="section-title mt-6 mb-2">
            Members <span class="text-muted-foreground">{{ membersSorted.length }}</span>
          </h2>
          <p v-if="!membersSorted.length" class="text-sm text-muted-foreground">Nobody has joined yet.</p>
          <ul v-else class="list-panel">
            <li v-for="m in membersSorted" :key="m.id" class="flex items-center gap-3 py-1.5 pr-1.5 pl-4">
              <UserAvatar :uid="m.id" :size="28" />
              <span class="mr-auto min-w-0 truncate text-sm font-medium">{{ memberName(m) }}</span>
              <Button variant="ghost" size="icon" class="text-muted-foreground" :aria-label="`Remove ${memberName(m)}`" @click="kick(m)"><X /></Button>
            </li>
          </ul>
        </TabsContent>

        <!-- Menu: pick quantities and place your order. Guests have no tabs, so for them it's a plain section. -->
        <component :is="uid ? TabsContent : 'section'" v-if="tab === 'menu'" value="menu">
          <h2 v-if="!uid" class="section-title mb-2">Menu</h2>
          <ul v-if="items.length" class="list-panel">
            <li
              v-for="item in items"
              :key="item.id"
              class="flex items-center gap-3 px-4 py-3 transition-colors"
              :class="uid && qty[item.id] ? 'bg-brand/20 dark:bg-brand/10' : ''"
            >
              <div class="min-w-0 flex-1">
                <!-- Only looking: name, dots, price, as on a printed menu. Ordering: the price sits under the name. -->
                <div class="flex gap-2">
                  <span class="min-w-0 font-medium wrap-break-word">{{ item.name }}</span>
                  <template v-if="!(uid && open)">
                    <Badge v-if="uid && qty[item.id]" variant="success" class="self-center tabular-nums" role="img" :aria-label="`You ordered ${qty[item.id]}`">
                      {{ qty[item.id] }}×
                    </Badge>
                    <span class="leader" aria-hidden="true"></span>
                    <span class="self-end font-mono text-[0.9375rem] font-medium">{{ formatMoney(item.priceCents) }}</span>
                  </template>
                </div>
                <div v-if="item.description" class="text-sm wrap-break-word text-muted-foreground">{{ item.description }}</div>
                <div v-if="uid && open" class="mt-0.5 font-mono text-sm font-medium">{{ formatMoney(item.priceCents) }}</div>
                <div v-if="item.addedBy && uid" class="mt-0.5 flex items-center gap-1 text-xs">
                  <MenuCreator :uid="item.addedBy" :size="16" prefix="Added by" />
                  <!-- Items you added: edit or remove them here. -->
                  <DropdownMenu v-if="canManageItem(item)" :modal="false">
                    <DropdownMenuTrigger as-child>
                      <Button variant="ghost" size="icon-sm" class="-my-2 text-muted-foreground" :aria-label="`More for ${item.name}`"><Ellipsis /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" @close-auto-focus="keepItemFormFocus">
                      <DropdownMenuItem @select="startEditItem(item)"><Pencil />Edit</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" @select="removeMyItem(item)"><Trash2 />Remove</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <QuantityStepper v-if="uid && open" :model-value="qty[item.id] || 0" :name="item.name" @update:model-value="setQty(item.id, $event)" />
            </li>
          </ul>
          <Empty v-else>
            <EmptyHeader>
              <EmptyMedia><UtensilsCrossed /></EmptyMedia>
              <EmptyTitle>This menu has no items yet.</EmptyTitle>
            </EmptyHeader>
          </Empty>

          <!-- Friends: add a missing item, or edit one you added -->
          <form v-if="itemForm.open" novalidate class="mt-3 flex flex-col gap-3 border bg-card p-4 shadow-hard-sm" @submit.prevent="submitItem">
            <h3 class="font-medium">{{ itemForm.editingId ? 'Edit your item' : 'Add a missing item' }}</h3>
            <div class="flex gap-2">
              <Input ref="itemNameInput" v-model="itemForm.name" class="flex-1" placeholder="Item name" aria-label="Item name" maxlength="80" />
              <InputGroup class="w-24 shrink-0 sm:w-32">
                <InputGroupAddon aria-hidden="true">{{ currencySymbol }}</InputGroupAddon>
                <InputGroupInput
                  v-model="itemForm.price"
                  type="number"
                  :inputmode="priceStep === '1' ? 'numeric' : 'decimal'"
                  min="0"
                  :step="priceStep"
                  class="no-spin pl-1 text-right tabular-nums"
                  :placeholder="pricePlaceholder"
                  aria-label="Price"
                />
              </InputGroup>
            </div>
            <Input v-model="itemForm.description" placeholder="Description (optional), e.g. extra spicy" aria-label="Description" maxlength="300" />
            <p v-if="itemForm.error" class="text-sm text-destructive" role="alert">{{ itemForm.error }}</p>
            <div class="flex flex-wrap items-center justify-end gap-2">
              <span class="mr-auto text-sm text-muted-foreground">Everyone will see your name next to it.</span>
              <Button type="button" variant="ghost" @click="cancelItemForm">Cancel</Button>
              <Button type="submit" variant="secondary" :disabled="itemForm.saving">{{ itemForm.editingId ? 'Save' : 'Add to menu' }}</Button>
            </div>
          </form>
          <Button v-if="canAddItems && !itemForm.open" variant="ghost" class="mt-2 -ml-3 text-muted-foreground" @click="startAddItem">
            <Plus />Something missing? Add an item
          </Button>

          <!-- Bottom bar: stays in view while scrolling a long menu -->
          <div class="bottom-bar mt-4">
            <!-- Signed out: read-only, with a way in. -->
            <div v-if="!uid" class="flex items-center justify-between gap-3">
              <span class="text-sm text-muted-foreground">
                {{ open ? "Sign in to place an order and see who's ordered." : 'Pre-orders are closed.' }}
              </span>
              <Button v-if="open" as-child>
                <RouterLink :to="loginLink"><LogIn />Sign in to order</RouterLink>
              </Button>
            </div>

            <template v-else>
              <Alert v-if="orderError" variant="destructive" class="mb-3">
                <CircleAlert />
                <AlertDescription>{{ orderError }}</AlertDescription>
              </Alert>
              <p v-if="!open && !myOrder" class="text-sm text-muted-foreground">You didn't order from this menu.</p>
              <template v-else>
                <!-- Your note: part of your order, next to its total and save button -->
                <template v-if="open && myItemCount > 0">
                  <Input
                    v-if="noteOpen"
                    ref="noteInput"
                    class="mb-3"
                    maxlength="200"
                    placeholder="Note, e.g. no cilantro, less spicy"
                    aria-label="Note with your order"
                    :model-value="note"
                    @update:model-value="setNote"
                    @keydown.enter="!saving && submitOrder()"
                  />
                  <Button
                    v-else
                    variant="ghost"
                    class="-mt-1.5 mb-1 -ml-3 max-w-[calc(100%+1.5rem)] justify-start font-sans text-sm tracking-normal normal-case"
                    :aria-label="note ? `Edit your note: ${note}` : undefined"
                    @click="openNote"
                  >
                    <MessageSquareText />
                    <span class="truncate">{{ note || 'Add a note' }}</span>
                    <span v-if="note" class="underline underline-offset-4">Edit</span>
                  </Button>
                </template>
                <p v-else-if="!open && myOrder?.note" class="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <MessageSquareText class="size-4 shrink-0" /><span class="wrap-break-word">{{ myOrder.note }}</span>
                </p>

                <div class="flex items-center gap-2">
                  <div class="mr-auto min-w-0">
                    <div class="text-3xl leading-none font-medium tracking-[-0.04em] tabular-nums">{{ formatMoney(myTotal) }}</div>
                    <div class="text-sm text-muted-foreground" aria-live="polite">
                      {{ myItemCount ? `${myItemCount} item${myItemCount === 1 ? '' : 's'}` : 'Nothing added' }}
                      <span v-if="dirty" class="whitespace-nowrap font-medium text-warning">not saved</span>
                      <span v-else-if="myOrder && open" class="whitespace-nowrap font-medium text-band-foreground"><Check class="mb-0.5 inline size-3.5" /> saved</span>
                    </div>
                  </div>
                  <template v-if="open">
                    <Button v-if="dirty" variant="ghost" size="lg" class="px-3" @click="resetQty">Undo</Button>
                    <Button size="lg" class="min-w-32" :disabled="saving || !dirty" @click="submitOrder">
                      <Spinner v-if="saving" />
                      {{ !myOrder ? 'Place order' : myItemCount ? 'Update order' : 'Remove order' }}
                    </Button>
                  </template>
                  <Badge v-else-if="myOrder?.paid" variant="success" class="text-sm"><Check />Paid</Badge>
                  <Badge v-else variant="warning" class="text-sm">Not paid yet</Badge>
                </div>
              </template>
            </template>
          </div>
        </component>

        <!-- Shopping list: how many of each item, for placing the real order -->
        <TabsContent v-if="tab === 'totals'" value="totals">
          <template v-if="itemTotals.length">
            <!-- Summary: same layout as Orders -->
            <div class="mb-3 flex items-center justify-between gap-3">
              <div>
                <div class="text-3xl leading-none font-medium tracking-[-0.04em] tabular-nums">{{ formatMoney(grandTotal) }}</div>
                <div class="text-sm text-muted-foreground">{{ totalQty }} {{ totalQty === 1 ? 'item' : 'items' }} to order</div>
              </div>
              <Button variant="outline" @click="copyShoppingList">
                <template v-if="listCopied"><Check />Copied</template>
                <template v-else><Copy />Copy list</template>
              </Button>
            </div>
            <div v-if="listCopyError" class="mb-3">
              <p class="mb-2 text-sm text-destructive" role="alert">{{ listCopyError }}</p>
              <Textarea :model-value="shoppingListText" readonly rows="6" aria-label="Shopping list as text" @focus="$event.target.select()" />
            </div>

            <ul class="list-panel">
              <li v-for="t in itemTotals" :key="t.id" class="flex items-start gap-3 px-4 py-3">
                <!-- The count, big and first: this is what you read out when ordering -->
                <span class="min-w-9 bg-sky px-1.5 text-center font-mono text-lg leading-7 font-medium text-brand-foreground">{{ t.qty }}×</span>
                <div class="min-w-0 flex-1">
                  <div class="flex gap-2">
                    <span class="min-w-0 font-medium wrap-break-word">{{ t.name }}</span>
                    <span class="leader" aria-hidden="true"></span>
                    <span class="self-end font-mono text-[0.9375rem] font-medium">{{ formatMoney(t.amount) }}</span>
                  </div>
                  <div v-if="t.qty > 1" class="text-sm text-muted-foreground tabular-nums">{{ formatMoney(t.amount / t.qty) }} each</div>
                </div>
              </li>
            </ul>
          </template>
          <Empty v-else>
            <EmptyHeader>
              <EmptyMedia><ShoppingBasket /></EmptyMedia>
              <EmptyTitle>No orders yet.</EmptyTitle>
            </EmptyHeader>
          </Empty>
          <!-- Notes people added to their orders -->
          <template v-if="orderNotes.length">
            <h2 class="section-title mt-6 mb-2">Notes</h2>
            <ul class="list-panel">
              <li v-for="n in orderNotes" :key="n.id" class="flex items-start gap-3 px-4 py-3 text-sm">
                <UserAvatar :uid="n.id" :name="n.name" :size="24" />
                <span class="min-w-0 self-center wrap-break-word"><span class="font-medium">{{ n.name }}:</span> {{ n.note }}</span>
              </li>
            </ul>
          </template>
        </TabsContent>

        <!-- Orders: each person's order (and paid ticks for the creator) -->
        <TabsContent v-if="tab === 'people'" value="people">
          <template v-if="people.length">
            <!-- Summary: how many, how much, and (for the creator) how much is paid -->
            <div class="mb-4">
              <div class="flex items-end justify-between gap-3">
                <div>
                  <div class="text-3xl leading-none font-medium tracking-[-0.04em] tabular-nums">{{ formatMoney(grandTotal) }}</div>
                  <div class="text-sm text-muted-foreground">{{ people.length }} {{ people.length === 1 ? 'person' : 'people' }}</div>
                </div>
                <div v-if="isOwner" class="text-right text-sm tabular-nums">
                  <div class="font-medium">{{ formatMoney(paidTotal) }} of {{ formatMoney(grandTotal) }} paid</div>
                  <div :class="unpaidCount ? 'text-warning' : 'text-success'">{{ unpaidCount ? `${unpaidCount} not paid yet` : 'Everyone has paid' }}</div>
                </div>
              </div>
              <Progress v-if="isOwner" class="mt-3" :model-value="paidPercent" aria-label="Paid so far" />
            </div>

            <ul class="list-panel">
              <li v-for="o in people" :key="o.id" class="flex items-start gap-3 p-4">
                <UserAvatar :uid="o.id" :name="o.displayName" :size="36" />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="truncate font-medium">{{ nameOf(o) }}</span>
                    <Badge v-if="o.id === uid" variant="secondary">You</Badge>
                    <span class="ml-auto font-mono font-medium">{{ formatMoney(totalOf(o)) }}</span>
                  </div>
                  <div class="flex items-start justify-between gap-3">
                    <!-- One item per line, counts lined up in their own column -->
                    <ul class="mt-1 min-w-0 text-sm">
                      <li v-for="[itemId, n] in orderLines(o, itemById)" :key="itemId" class="flex gap-2 py-0.5">
                        <span class="min-w-6 shrink-0 font-medium text-muted-foreground tabular-nums">{{ n }}×</span>
                        <span class="min-w-0 wrap-break-word">{{ itemById[itemId].name }}</span>
                      </li>
                    </ul>
                    <!-- Creator: tap to mark paid / unpaid -->
                    <label
                      v-if="isOwner"
                      class="-mt-1 -mr-2 flex h-11 shrink-0 cursor-pointer items-center gap-2 px-2 text-sm font-medium transition-colors hover:bg-accent md:h-9"
                      :class="o.paid ? 'text-success' : 'text-muted-foreground'"
                      :for="`paid-${o.id}`"
                    >
                      <Checkbox :id="`paid-${o.id}`" :model-value="!!o.paid" :aria-label="`${nameOf(o)} has paid`" @update:model-value="togglePaid(o, $event)" />
                      Paid
                    </label>
                    <Badge v-else-if="o.paid" variant="success" class="mt-1.5"><Check />Paid</Badge>
                  </div>
                  <p v-if="o.note" class="mt-1.5 flex gap-2 text-sm text-muted-foreground">
                    <MessageSquareText class="mt-0.5 size-4 shrink-0" /><span class="min-w-0 wrap-break-word">{{ o.note }}</span>
                  </p>
                </div>
              </li>
            </ul>
          </template>
          <Empty v-else>
            <EmptyHeader>
              <EmptyMedia><Users /></EmptyMedia>
              <EmptyTitle>Nobody has ordered yet.</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </TabsContent>
      </Tabs>
    </template>
  </div>
</template>
