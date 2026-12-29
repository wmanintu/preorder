<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuthStore } from '../stores/auth'
import { useNow } from '../composables/useNow'
import PixelWordmark from '../components/PixelWordmark.vue'
import DeadlineBadge from '../components/DeadlineBadge.vue'
import AvatarStack from '../components/AvatarStack.vue'
import MenuCreator from '../components/MenuCreator.vue'
import NewMenuButton from '../components/NewMenuButton.vue'
import { closedMs, deadlineMs, isMenuOpen, itemsCol, ordersCol, watchJoinedMenus } from '../services/menus'
import { formatMoney, formatWhen } from '../utils/format'
import { indexItems, orderItemCount, orderLines, orderTotal } from '../utils/orders'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { CircleAlert, CircleCheck, Lock, UtensilsCrossed } from '@lucide/vue'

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

// { lines: "2× Khao Soi, 1× Spring Rolls", total: "฿270" } for a menu I've ordered from, else null.
function myOrderSummary(menuId) {
  const order = myOrderByMenu.value[menuId]
  const items = itemsByMenu.value[menuId]
  if (!order || !items) return null
  const lines = orderLines(order, items).map(([id, n]) => `${n}× ${items[id].name}`).join(', ')
  return { lines, total: formatMoney(orderTotal(order, items)) }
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
  <div class="page pb-6 sm:pb-8">
    <div class="band mb-8 flex flex-wrap items-end justify-between gap-x-3 gap-y-5 pt-3 pb-8 sm:pb-10">
      <PixelWordmark class="mb-3 w-full sm:mb-6" />
      <h1 class="display min-w-0 tracking-[-0.03em] wrap-break-word">Hi, {{ authStore.user?.displayName || 'there' }}</h1>
      <NewMenuButton v-if="uid" />
    </div>

    <Alert v-if="error" variant="destructive" class="mb-6">
      <CircleAlert />
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <section>
      <h2 class="section-title mb-3">Open for pre-order</h2>
      <div v-if="!loaded && !error" class="grid gap-3 sm:grid-cols-2" role="status" aria-label="Loading menus">
        <Skeleton v-for="n in 2" :key="n" class="h-44 rounded-xl" />
      </div>
      <Empty v-else-if="loaded && !openMenus.length">
        <EmptyHeader>
          <EmptyMedia><UtensilsCrossed /></EmptyMedia>
          <EmptyTitle>Nothing to pre-order right now</EmptyTitle>
          <EmptyDescription>When a friend opens a menu it shows up here. Or start one yourself.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent v-if="!uid">
          <Button as-child><RouterLink :to="{ name: 'login' }">Sign in to make a menu</RouterLink></Button>
        </EmptyContent>
      </Empty>
      <!-- Open menus are what people come for: big cards, two across when there's room. -->
      <ul v-else class="grid gap-5 pr-1.5" :class="openMenus.length > 1 ? 'sm:grid-cols-2' : ''">
        <li v-for="m in openMenus" :key="m.id" class="min-w-0">
          <RouterLink
            :to="{ name: 'menu', params: { id: m.id } }"
            class="flex h-full flex-col border bg-card shadow-hard outline-none transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_var(--hard-shadow)] focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <div class="flex flex-1 flex-col gap-2 p-4">
              <div class="flex flex-wrap items-center gap-1.5">
                <DeadlineBadge :menu="m" :now="now" />
                <Badge v-if="m.visibility === 'private'" variant="outline"><Lock />Private</Badge>
              </div>
              <h3 class="text-2xl leading-tight font-medium tracking-[-0.025em] wrap-break-word">{{ m.title }}</h3>
              <p v-if="m.description" class="line-clamp-2 text-sm text-muted-foreground">{{ m.description }}</p>
              <p v-if="m.closesAt" class="text-sm text-muted-foreground">Closes {{ formatWhen(m.closesAt.toDate()) }}</p>
              <!-- Names and photos are for signed-in friends only. -->
              <div v-if="uid" class="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1 text-sm">
                <MenuCreator :uid="m.ownerId" />
                <span v-if="ordersByMenu[m.id]?.length" class="flex items-center gap-2 text-muted-foreground">
                  <AvatarStack :people="ordersByMenu[m.id]" :max="4" :size="24" />
                  {{ ordersByMenu[m.id].length }} ordered
                </span>
              </div>
            </div>
            <!-- Your own order on this menu -->
            <template v-if="uid && m.id in myOrderByMenu">
              <div v-if="myOrderSummary(m.id)" class="flex items-center gap-2 border-t border-brand-foreground bg-brand px-4 py-3 text-sm text-brand-foreground">
                <CircleCheck class="size-4 shrink-0" />
                <span class="min-w-0 truncate">You: {{ myOrderSummary(m.id).lines }}</span>
                <span class="ml-auto shrink-0 font-mono font-medium">{{ myOrderSummary(m.id).total }}</span>
              </div>
              <div v-else class="border-t px-4 py-3 text-sm text-muted-foreground">You haven't ordered yet</div>
            </template>
          </RouterLink>
        </li>
      </ul>
    </section>

    <!-- Closed menus are the archive: compact rows. -->
    <section v-if="closedMenus.length" class="mt-10">
      <h2 class="section-title mb-3">Closed</h2>
      <ul class="list-panel">
        <li v-for="m in shownClosed" :key="m.id">
          <RouterLink
            :to="{ name: 'menu', params: { id: m.id } }"
            class="flex flex-col gap-1 px-4 py-3 text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span class="flex items-center gap-3">
              <span class="mr-auto min-w-0 truncate text-base font-medium">{{ m.title }}</span>
              <Lock v-if="m.visibility === 'private'" class="-ml-1.5 size-3.5 shrink-0 text-muted-foreground" role="img" aria-label="Private" />
              <span v-if="uid && ordersByMenu[m.id]?.length" class="flex shrink-0 items-center gap-2 text-muted-foreground">
                <AvatarStack :people="ordersByMenu[m.id]" :max="3" :size="22" />
                {{ ordersByMenu[m.id].length }} ordered
              </span>
            </span>
            <span class="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
              <MenuCreator v-if="uid" :uid="m.ownerId" :size="18" />
              <span>Closed {{ formatWhen(new Date(closedMs(m, now))) }}</span>
            </span>
            <!-- Your own order, and whether you've paid (not on your own menu) -->
            <span v-if="uid && myOrderSummary(m.id)" class="flex items-center gap-2">
              <span class="min-w-0 truncate">You: {{ myOrderSummary(m.id).lines }}</span>
              <span class="ml-auto shrink-0 font-mono font-medium">{{ myOrderSummary(m.id).total }}</span>
              <template v-if="m.ownerId !== uid">
                <Badge v-if="myOrderByMenu[m.id].paid" variant="success">Paid</Badge>
                <Badge v-else variant="warning">Not paid yet</Badge>
              </template>
            </span>
          </RouterLink>
        </li>
      </ul>
      <Button v-if="closedMenus.length > CLOSED_SHOWN" variant="ghost" class="mt-2 w-full text-muted-foreground" @click="showAllClosed = !showAllClosed">
        {{ showAllClosed ? 'Show fewer' : `Show ${closedMenus.length - CLOSED_SHOWN} more` }}
      </Button>
    </section>
  </div>
</template>
