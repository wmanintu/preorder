<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuthStore } from '../stores/auth'
import { useConfirmStore } from '../stores/confirm'
import { useNow } from '../composables/useNow'
import DeadlineBadge from '../components/DeadlineBadge.vue'
import NewMenuButton from '../components/NewMenuButton.vue'
import { deadlineMs, deleteTemplate, isMenuOpen, itemsCol, ordersCol, templatesCol } from '../services/menus'
import { indexItems, orderTotal } from '../utils/orders'
import { formatWhen, formatMoney } from '../utils/format'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Banknote, BookmarkPlus, CheckCheck, CircleAlert, ClipboardList, Lock, Plus, Trash2 } from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const confirmDialog = useConfirmStore()
const uid = authStore.user.uid
const now = useNow(30000)

// The tab lives in the URL (?tab=templates) so links and the back button work.
const tab = computed(() => (route.query.tab === 'templates' ? 'templates' : 'menus'))
const setTab = (name) => router.replace({ query: name === 'templates' ? { tab: 'templates' } : {} })

const menus = ref([])
const templates = ref([])
const loaded = ref({ menus: false, templates: false })
const error = ref('')
const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))

const unsubs = [
  onSnapshot(
    query(collection(db, 'menus'), where('ownerId', '==', uid)),
    (snap) => {
      menus.value = toList(snap)
      loaded.value.menus = true
    },
    (err) => (error.value = err.message),
  ),
  onSnapshot(
    query(templatesCol(), where('ownerId', '==', uid)),
    (snap) => {
      templates.value = toList(snap)
      loaded.value.templates = true
    },
    (err) => (error.value = err.message),
  ),
]

const createdMs = (m) => m.createdAt?.toMillis?.() ?? 0
// Open: closing soonest first, no-deadline last. Closed: newest first.
const openMenus = computed(() =>
  menus.value.filter((m) => isMenuOpen(m, now.value)).sort((a, b) => (deadlineMs(a) ?? Infinity) - (deadlineMs(b) ?? Infinity)),
)
const closedMenus = computed(() => menus.value.filter((m) => !isMenuOpen(m, now.value)).sort((a, b) => createdMs(b) - createdMs(a)))
const templatesSorted = computed(() => [...templates.value].sort((a, b) => a.title.localeCompare(b.title)))

// ---------- Order summary per menu (count, total, paid) ----------
const orderUnsubs = new Map()
const menuIds = computed(() => menus.value.map((m) => m.id))
let unmounted = false

// Totals come from each order's quantities and the menu's current prices, so both the
// orders and the items of every menu are watched.
const ordersByMenu = ref({}) // menuId -> orders
const itemsByMenu = ref({}) // menuId -> itemId -> item
const stats = computed(() => {
  const out = {}
  for (const [id, all] of Object.entries(ordersByMenu.value)) {
    const items = itemsByMenu.value[id] || {}
    const orders = all.map((o) => ({ paid: !!o.paid, total: orderTotal(o, items) })).filter((o) => o.total > 0)
    out[id] = {
      count: orders.length,
      paid: orders.filter((o) => o.paid).length,
      totalCents: orders.reduce((sum, o) => sum + o.total, 0),
    }
  }
  return out
})

function listenOrders(id) {
  const retry = () => {
    // A menu I just created may not be on the server yet: try again shortly.
    orderUnsubs.get(id)?.()
    orderUnsubs.delete(id)
    setTimeout(() => !unmounted && menuIds.value.includes(id) && !orderUnsubs.has(id) && listenOrders(id), 3000)
  }
  const stopOrders = onSnapshot(
    ordersCol(id),
    (snap) => (ordersByMenu.value = { ...ordersByMenu.value, [id]: snap.docs.map((d) => d.data()) }),
    retry,
  )
  const stopItems = onSnapshot(
    itemsCol(id),
    (snap) => (itemsByMenu.value = { ...itemsByMenu.value, [id]: indexItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))) }),
    retry,
  )
  orderUnsubs.set(id, () => {
    stopOrders()
    stopItems()
  })
}
watch(
  menuIds,
  (ids) => {
    for (const [id, unsub] of orderUnsubs) {
      if (ids.includes(id)) continue
      unsub()
      orderUnsubs.delete(id)
    }
    for (const id of ids) if (!orderUnsubs.has(id)) listenOrders(id)
  },
  { immediate: true },
)
onUnmounted(() => {
  unmounted = true
  unsubs.forEach((unsub) => unsub())
  orderUnsubs.forEach((unsub) => unsub())
})

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const unpaidCount = computed(() =>
  closedMenus.value.reduce((sum, m) => sum + (stats.value[m.id] ? stats.value[m.id].count - stats.value[m.id].paid : 0), 0),
)

async function removeTemplate(t) {
  const ok = await confirmDialog.ask({
    title: 'Delete template?',
    body: `"${t.title}" will be deleted. Menus made from it are not affected.`,
    confirmText: 'Delete',
    variant: 'danger',
  })
  if (!ok) return
  try {
    await deleteTemplate(t.id)
  } catch (err) {
    error.value = err.message
  }
}
</script>

<template>
  <div class="page py-6 sm:py-8">
    <div class="mb-6 flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">My menus</h1>
      <NewMenuButton />
    </div>

    <Alert v-if="error" variant="destructive" class="mb-6">
      <CircleAlert />
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Tabs :model-value="tab" class="gap-6" @update:model-value="setTab">
      <TabsList class="sm:w-80">
        <TabsTrigger value="menus">Menus<span class="text-xs text-muted-foreground tabular-nums">{{ menus.length }}</span></TabsTrigger>
        <TabsTrigger value="templates">Templates<span class="text-xs text-muted-foreground tabular-nums">{{ templates.length }}</span></TabsTrigger>
      </TabsList>

      <!-- ===== Menus tab ===== -->
      <TabsContent value="menus">
        <div v-if="!loaded.menus && !error" class="flex flex-col gap-3" role="status" aria-label="Loading your menus">
          <Skeleton class="h-6 w-24" />
          <Skeleton class="h-20 rounded-xl" />
          <Skeleton class="mt-6 h-6 w-24" />
          <Skeleton class="h-52 rounded-xl" />
        </div>

        <Empty v-else-if="loaded.menus && !menus.length">
          <EmptyHeader>
            <EmptyMedia><ClipboardList /></EmptyMedia>
            <EmptyTitle>You haven't made a menu yet.</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button as-child><RouterLink :to="{ name: 'menu-new' }">Create your first menu</RouterLink></Button>
          </EmptyContent>
        </Empty>

        <template v-else-if="loaded.menus">
          <section>
            <h2 class="section-title mb-3">Open <span class="font-normal text-muted-foreground tabular-nums">{{ openMenus.length }}</span></h2>
            <ul v-if="openMenus.length" class="list-panel">
              <li v-for="m in openMenus" :key="m.id">
                <RouterLink
                  :to="{ name: 'menu', params: { id: m.id } }"
                  class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                >
                  <span class="min-w-0">
                    <span class="flex items-center gap-1.5">
                      <span class="truncate text-base font-medium">{{ m.title }}</span>
                      <Lock v-if="m.visibility === 'private'" class="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label="Private" />
                    </span>
                    <span v-if="stats[m.id]" class="text-muted-foreground tabular-nums">{{ plural(stats[m.id].count, 'order') }}, {{ formatMoney(stats[m.id].totalCents) }}</span>
                  </span>
                  <DeadlineBadge :menu="m" :now="now" />
                </RouterLink>
              </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">Nothing open right now. Start a new menu, or reopen a closed one.</p>
          </section>

          <section class="mt-10">
            <h2 class="section-title mb-3 justify-between">
              <span>Closed <span class="font-normal text-muted-foreground tabular-nums">{{ closedMenus.length }}</span></span>
              <span v-if="unpaidCount" class="flex items-center gap-1.5 text-sm font-medium text-warning">
                <Banknote class="size-4" />{{ plural(unpaidCount, 'order') }} not paid yet
              </span>
            </h2>
            <ul v-if="closedMenus.length" class="list-panel">
              <li v-for="m in closedMenus" :key="m.id">
                <RouterLink
                  :to="{ name: 'menu', params: { id: m.id } }"
                  class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                >
                  <span class="min-w-0">
                    <span class="flex items-center gap-1.5">
                      <span class="truncate text-base font-medium">{{ m.title }}</span>
                      <Lock v-if="m.visibility === 'private'" class="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label="Private" />
                    </span>
                    <span class="text-muted-foreground tabular-nums">
                      <!-- Deadline passed: it closed then. Otherwise the creator closed it by hand. -->
                      <template v-if="m.closesAt && m.closesAt.toMillis() <= now">Closed {{ formatWhen(m.closesAt.toDate()) }}</template>
                      <template v-else-if="m.updatedAt">Closed {{ formatWhen(m.updatedAt.toDate()) }}</template>
                      <template v-else>Closed</template>
                      <template v-if="stats[m.id]?.count">, {{ formatMoney(stats[m.id].totalCents) }}</template>
                    </span>
                  </span>
                  <template v-if="stats[m.id]">
                    <Badge v-if="!stats[m.id].count" variant="secondary">No orders</Badge>
                    <Badge v-else-if="stats[m.id].paid === stats[m.id].count" variant="success"><CheckCheck />All paid</Badge>
                    <Badge v-else variant="warning"><Banknote />{{ stats[m.id].paid }}/{{ stats[m.id].count }} paid</Badge>
                  </template>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="text-sm text-muted-foreground">Closed menus show up here, so you can track who has paid.</p>
          </section>
        </template>
      </TabsContent>

      <!-- ===== Templates tab ===== -->
      <TabsContent value="templates">
        <Skeleton v-if="!loaded.templates && !error" class="h-36 rounded-xl" role="status" aria-label="Loading your templates" />

        <Empty v-else-if="loaded.templates && !templates.length">
          <EmptyHeader>
            <EmptyMedia><BookmarkPlus /></EmptyMedia>
            <EmptyTitle>No templates yet.</EmptyTitle>
            <EmptyDescription>
              Open one of your menus and choose <strong class="font-medium text-foreground">Save as template</strong>, or turn on
              <strong class="font-medium text-foreground">Save as a template</strong> when creating a menu.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>

        <ul v-else-if="loaded.templates" class="list-panel">
          <li v-for="t in templatesSorted" :key="t.id" class="flex items-center gap-1 py-3 pr-2 pl-4 text-sm">
            <div class="mr-auto min-w-0 pr-2">
              <div class="flex items-center gap-1.5">
                <span class="truncate text-base font-medium">{{ t.title }}</span>
                <Lock v-if="t.visibility === 'private'" class="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label="Private" />
              </div>
              <div class="truncate text-muted-foreground">
                {{ plural(t.items.length, 'item') }}<template v-if="t.items.length">: {{ t.items.map((i) => i.name).join(', ') }}</template>
              </div>
            </div>
            <Button as-child variant="outline" size="sm">
              <RouterLink :to="{ name: 'menu-new', query: { template: t.id } }"><Plus />Use</RouterLink>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              class="text-muted-foreground hover:text-destructive"
              title="Delete template"
              :aria-label="`Delete template ${t.title}`"
              @click="removeTemplate(t)"
            >
              <Trash2 />
            </Button>
          </li>
        </ul>
      </TabsContent>
    </Tabs>
  </div>
</template>
