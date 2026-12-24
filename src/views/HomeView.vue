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
import { closedMs, deadlineMs, isMenuOpen, itemsCol, ordersCol, watchJoinedMenus } from '../services/menus'
import { formatCountdown, formatMoney, formatWhen } from '../utils/format'
import { indexItems, orderItemCount, orderLines, orderTotal } from '../utils/orders'

// Home: what's open for pre-order right now, then menus that have closed. Managing your
// own menus and templates lives on the My menus page.
// Signed-out visitors see public menus only (read-only); they can't see who ordered.
const authStore = useAuthStore()
const uid = authStore.user?.uid || null
const now = useNow(30000)

const publicMenus = ref([])
const myMenus = ref([]) // my own menus (public ones also arrive via publicMenus)
const loaded = ref(false)
const error = ref('')

const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))
const onError = (err) => (error.value = err.message)

const unsubs = [
  onSnapshot(
    query(collection(db, 'menus'), where('visibility', '==', 'public')),
    (snap) => {
      publicMenus.value = toList(snap)
      loaded.value = true
    },
    onError,
  ),
]
const joined = ref({})
if (uid) {
  // My own menus (incl. private ones).
  unsubs.push(
    onSnapshot(
      query(collection(db, 'menus'), where('ownerId', '==', uid)),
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
const allMenus = computed(() => {
  const all = new Map()
  for (const m of [...publicMenus.value, ...Object.values(joined.value), ...myMenus.value]) all.set(m.id, m)
  return [...all.values()]
})
const openMenus = computed(() => allMenus.value.filter((m) => isMenuOpen(m, now.value)).sort(byDeadline))

// Closed menus, most recently closed first. Only a few until you ask for the rest.
const CLOSED_SHOWN = 5
const showAllClosed = ref(false)
const closedMenus = computed(() =>
  allMenus.value.filter((m) => !isMenuOpen(m, now.value)).sort((a, b) => closedMs(b, now.value) - closedMs(a, now.value)),
)
const shownClosed = computed(() => (showAllClosed.value ? closedMenus.value : closedMenus.value.slice(0, CLOSED_SHOWN)))

// Who ordered from each menu on the page (live). One listener per menu, started and
// stopped as menus come and go.
const ordersByMenu = ref({})
const myOrderByMenu = ref({}) // menuId -> my order (null if I haven't ordered)
const itemsByMenu = ref({}) // menuId -> itemId -> item, to name and price my order
const orderUnsubs = new Map()
const shownIds = computed(() => [...openMenus.value, ...shownClosed.value].map((m) => m.id))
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
          if (!unmounted && shownIds.value.includes(id) && !orderUnsubs.has(id)) listenOrders(id)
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
  shownIds,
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
        <p class="small text-body-secondary mb-0">When a friend opens a menu it shows up here. Or start one yourself.</p>
        <RouterLink v-if="!uid" :to="{ name: 'login' }" class="btn btn-primary mt-3">Sign in to make a menu</RouterLink>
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

    <section v-if="closedMenus.length" class="mb-4">
      <h2 class="section-head"><i class="bi bi-clock-history"></i>Closed</h2>
      <div class="list-group list-flat">
        <RouterLink
          v-for="m in shownClosed"
          :key="m.id"
          :to="{ name: 'menu', params: { id: m.id } }"
          class="list-group-item list-group-item-action d-flex flex-wrap align-items-center gap-3 py-3"
        >
          <div class="me-auto" style="min-width: 0">
            <div class="fw-semibold">
              {{ m.title }}
              <i v-if="m.visibility === 'private'" class="bi bi-lock-fill text-body-secondary small ms-1" title="Private"></i>
            </div>
            <div v-if="uid" class="small"><MenuCreator :uid="m.ownerId" /></div>
            <div class="small text-body-secondary">Closed {{ formatWhen(new Date(closedMs(m, now))) }}</div>
            <!-- Your own order, and whether you've paid (not on your own menu) -->
            <div v-if="uid && myOrderText(m.id)" class="small mt-2 d-flex gap-2">
              <span class="text-truncate">You: {{ myOrderText(m.id) }}</span>
              <template v-if="m.ownerId !== uid">
                <span v-if="myOrderByMenu[m.id].paid" class="flex-shrink-0 text-success-emphasis">Paid</span>
                <span v-else class="flex-shrink-0 text-warning-emphasis">Not paid yet</span>
              </template>
            </div>
          </div>
          <div v-if="uid && ordersByMenu[m.id]?.length" class="d-flex align-items-center gap-2 small text-body-secondary">
            <AvatarStack :people="ordersByMenu[m.id]" :max="5" :size="28" />
            <span>{{ ordersByMenu[m.id].length }} ordered</span>
          </div>
          <i class="bi bi-chevron-right text-body-tertiary d-none d-sm-inline"></i>
        </RouterLink>
      </div>
      <button v-if="closedMenus.length > CLOSED_SHOWN" class="btn btn-link btn-sm px-0 mt-2 text-decoration-none" @click="showAllClosed = !showAllClosed">
        {{ showAllClosed ? 'Show fewer' : `Show ${closedMenus.length - CLOSED_SHOWN} more` }}
      </button>
    </section>
  </div>
</template>
