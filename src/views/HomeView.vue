<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuthStore } from '../stores/auth'
import { useNow } from '../composables/useNow'
import LiveBadge from '../components/LiveBadge.vue'
import AvatarStack from '../components/AvatarStack.vue'
import MenuCreator from '../components/MenuCreator.vue'
import NewMenuButton from '../components/NewMenuButton.vue'
import { deadlineMs, isMenuOpen, itemsCol, ordersCol, watchJoinedMenus } from '../services/menus'
import { formatCountdown, formatMoney } from '../utils/format'
import { indexItems, orderItemCount, orderLines, orderTotal } from '../utils/orders'

// Home: only what's open for pre-order right now. Managing your own menus and
// templates lives on the My menus page.
// Signed-out visitors see public menus only (read-only); they can't see who ordered.
const authStore = useAuthStore()
const uid = authStore.user?.uid || null
const now = useNow(30000)

const publicMenus = ref([])
const myMenus = ref([]) // my own open menus (public ones also arrive via publicMenus)
const loaded = ref(false)
const error = ref('')

const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))
const onError = (err) => (error.value = err.message)

const unsubs = [
  onSnapshot(
    query(collection(db, 'menus'), where('visibility', '==', 'public'), where('status', '==', 'open')),
    (snap) => {
      publicMenus.value = toList(snap)
      loaded.value = true
    },
    onError,
  ),
]
const joined = ref({})
if (uid) {
  // My own open menus (incl. private ones).
  unsubs.push(
    onSnapshot(
      query(collection(db, 'menus'), where('ownerId', '==', uid), where('status', '==', 'open')),
      (snap) => (myMenus.value = toList(snap)),
      onError,
    ),
  )
  // Private menus I joined through an invite link.
  unsubs.push(
    watchJoinedMenus(uid, (menuId, menu) => {
      const next = { ...joined.value }
      if (menu) next[menuId] = menu
      else delete next[menuId]
      joined.value = next
    }),
  )
}
onUnmounted(() => unsubs.forEach((unsub) => unsub()))

// Soonest deadline first; menus with no deadline after those.
const byDeadline = (a, b) => (deadlineMs(a) ?? Infinity) - (deadlineMs(b) ?? Infinity)
// Public menus + private menus I joined + my own private menus, without duplicates.
const openMenus = computed(() => {
  const all = new Map()
  for (const m of [...publicMenus.value, ...Object.values(joined.value), ...myMenus.value]) all.set(m.id, m)
  return [...all.values()].filter((m) => isMenuOpen(m, now.value)).sort(byDeadline)
})
// Who ordered from each open menu (live). One listener per open menu, started and
// stopped as menus open and close.
const ordersByMenu = ref({})
const myOrderByMenu = ref({}) // menuId -> my order (null if I haven't ordered)
const itemsByMenu = ref({}) // menuId -> itemId -> item, to name and price my order
const orderUnsubs = new Map()
const openIds = computed(() => openMenus.value.map((m) => m.id))
let unmounted = false

function listenOrders(id) {
  const stopItems = onSnapshot(
    itemsCol(id),
    (snap) => (itemsByMenu.value = { ...itemsByMenu.value, [id]: indexItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))) }),
    () => {},
  )
  const stopOrders = onSnapshot(
      ordersCol(id),
      (snap) => {
        const mine = snap.docs.find((d) => d.id === uid)?.data()
        myOrderByMenu.value = { ...myOrderByMenu.value, [id]: mine && orderItemCount(mine) > 0 ? mine : null }
        const people = snap.docs
          .map((d) => ({ uid: d.id, name: d.data().displayName, at: d.data().updatedAt?.toMillis?.() ?? Date.now(), count: orderItemCount(d.data()) }))
          .filter((p) => p.count > 0)
          .sort((a, b) => b.at - a.at) // most recent first
        ordersByMenu.value = { ...ordersByMenu.value, [id]: people }
      },
      () => {
        // Refused: usually a menu I just created that hasn't reached the server yet. Try again shortly.
        stopItems()
        orderUnsubs.delete(id)
        setTimeout(() => {
          if (!unmounted && openIds.value.includes(id) && !orderUnsubs.has(id)) listenOrders(id)
        }, 3000)
      },
    )
  orderUnsubs.set(id, () => {
    stopOrders()
    stopItems()
  })
}

// "2× Khao Soi, 1× Spring Rolls · ฿270" for a menu I've ordered from.
function myOrderText(menuId) {
  const order = myOrderByMenu.value[menuId]
  const items = itemsByMenu.value[menuId]
  if (!order || !items) return ''
  const lines = orderLines(order, items).map(([id, n]) => `${n}× ${items[id].name}`).join(', ')
  return `${lines} · ${formatMoney(orderTotal(order, items))}`
}

watch(
  openIds,
  (ids) => {
    for (const [id, unsub] of orderUnsubs) {
      if (ids.includes(id)) continue
      unsub()
      orderUnsubs.delete(id)
      const { [id]: _gone, ...rest } = ordersByMenu.value
      ordersByMenu.value = rest
      const { [id]: _mine, ...otherMine } = myOrderByMenu.value
      myOrderByMenu.value = otherMine
    }
    // Orders (who ordered) are for signed-in people only.
    if (uid) for (const id of ids) if (!orderUnsubs.has(id)) listenOrders(id)
  },
  { immediate: true },
)
onUnmounted(() => {
  unmounted = true
  orderUnsubs.forEach((unsub) => unsub())
})
</script>

<template>
  <div class="container py-4">
    <div class="d-flex align-items-center mb-3">
      <h1 class="h3 mb-0 me-auto">Hi, {{ authStore.user?.displayName || 'there' }} 👋</h1>
      <NewMenuButton v-if="uid" />
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <section class="mb-4">
      <h2 class="section-head"><i class="bi bi-basket"></i>Open for pre-order</h2>
      <div v-if="!loaded" class="text-center py-5"><div class="spinner-border text-primary"></div></div>
      <div v-else-if="!openMenus.length" class="empty-state">
        <i class="bi bi-cup-hot fs-1 text-body-secondary"></i>
        <p class="mt-2 mb-1 fw-semibold">Nothing to pre-order right now</p>
        <p class="small text-body-secondary mb-3">When a friend opens a menu it shows up here. Or start one yourself.</p>
        <RouterLink v-if="uid" :to="{ name: 'menu-new' }" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>New menu</RouterLink>
        <RouterLink v-else :to="{ name: 'login' }" class="btn btn-primary">Sign in to make a menu</RouterLink>
      </div>
      <div v-else class="list-group list-flat">
        <RouterLink
          v-for="m in openMenus"
          :key="m.id"
          :to="{ name: 'menu', params: { id: m.id } }"
          class="list-group-item list-group-item-action d-flex flex-wrap align-items-center gap-3 py-3"
        >
          <div class="me-auto" style="min-width: 0">
            <div class="fw-semibold text-body-emphasis">{{ m.title }}</div>
            <!-- Names and photos are for signed-in friends only. -->
            <div v-if="uid" class="small"><MenuCreator :uid="m.ownerId" /></div>
            <div v-if="m.description" class="small text-body-secondary text-truncate">{{ m.description }}</div>
            <div class="mt-1 d-flex flex-wrap align-items-center gap-1">
              <LiveBadge />
              <span v-if="m.closesAt" class="badge bg-body-secondary text-body border"><i class="bi bi-clock me-1"></i>{{ formatCountdown(m.closesAt.toMillis() - now) }}</span>
              <span v-else class="icon-inline text-body-secondary px-1" title="No deadline" aria-label="No deadline"><i class="bi bi-infinity"></i></span>
              <span v-if="m.visibility === 'private'" class="badge bg-dark-subtle text-dark-emphasis border"><i class="bi bi-lock-fill me-1"></i>private</span>
            </div>
            <!-- Your own order on this menu -->
            <template v-if="uid && m.id in myOrderByMenu">
              <div v-if="myOrderText(m.id)" class="small mt-2 text-success-emphasis text-truncate">
                <i class="bi bi-check-circle-fill me-1"></i>You: {{ myOrderText(m.id) }}
              </div>
              <div v-else class="small mt-2 text-body-secondary"><i class="bi bi-circle me-1"></i>You haven't ordered yet</div>
            </template>
          </div>
          <div v-if="uid" class="d-flex align-items-center gap-2 small text-body-secondary">
            <template v-if="ordersByMenu[m.id]?.length">
              <AvatarStack :people="ordersByMenu[m.id]" :max="5" :size="28" />
              <span>{{ ordersByMenu[m.id].length }} ordered</span>
            </template>
          </div>
          <i class="bi bi-chevron-right text-body-tertiary d-none d-sm-inline"></i>
        </RouterLink>
      </div>
    </section>

  </div>
</template>
