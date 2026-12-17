<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuthStore } from '../stores/auth'
import { useConfirmStore } from '../stores/confirm'
import { useNow } from '../composables/useNow'
import LiveBadge from '../components/LiveBadge.vue'
import NewMenuButton from '../components/NewMenuButton.vue'
import { deadlineMs, deleteTemplate, isMenuOpen, itemsCol, ordersCol, templatesCol } from '../services/menus'
import { indexItems, orderTotal } from '../utils/orders'
import { formatCountdown, formatWhen, formatMoney } from '../utils/format'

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
  <div class="container py-4" style="max-width: 900px">
    <div class="d-flex align-items-center mb-3">
      <h1 class="h3 mb-0 me-auto">My menus</h1>
      <NewMenuButton />
    </div>

    <ul class="nav nav-underline mb-3" role="tablist">
      <li class="nav-item" role="presentation">
        <button class="nav-link" :class="{ active: tab === 'menus' }" role="tab" :aria-selected="tab === 'menus'" @click="setTab('menus')">
          <i class="bi bi-journal-text me-1"></i>Menus
          <span class="badge rounded-pill bg-body-secondary text-body ms-1">{{ menus.length }}</span>
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button class="nav-link" :class="{ active: tab === 'templates' }" role="tab" :aria-selected="tab === 'templates'" @click="setTab('templates')">
          <i class="bi bi-bookmark me-1"></i>Templates
          <span class="badge rounded-pill bg-body-secondary text-body ms-1">{{ templates.length }}</span>
        </button>
      </li>
    </ul>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <!-- ===== Menus tab ===== -->
    <div v-if="tab === 'menus'" role="tabpanel">
      <div v-if="!loaded.menus" class="text-center py-5"><div class="spinner-border text-primary"></div></div>

      <div v-else-if="!menus.length" class="empty-state">
        <i class="bi bi-journal-plus fs-1 text-body-secondary"></i>
        <p class="mt-2 mb-3">You haven't made a menu yet.</p>
        <RouterLink :to="{ name: 'menu-new' }" class="btn btn-primary">Create your first menu</RouterLink>
      </div>

      <template v-else>
        <section class="mb-5">
          <h2 class="section-head">Open · {{ openMenus.length }}</h2>
          <div>
            <ul class="list-group list-flat">
              <RouterLink
                v-for="m in openMenus"
                :key="m.id"
                :to="{ name: 'menu', params: { id: m.id } }"
                class="list-group-item list-group-item-action d-flex flex-wrap align-items-center gap-2 py-3"
              >
                <div class="me-auto">
                  <div class="fw-semibold">
                    {{ m.title }}
                    <i v-if="m.visibility === 'private'" class="bi bi-lock-fill text-body-secondary small ms-1" title="Private"></i>
                  </div>
                  <div class="small text-body-secondary">
                    <template v-if="stats[m.id]">{{ plural(stats[m.id].count, 'order') }} · {{ formatMoney(stats[m.id].totalCents) }}</template>
                  </div>
                </div>
                <span v-if="m.closesAt" class="small text-body-secondary"><i class="bi bi-clock me-1"></i>{{ formatCountdown(m.closesAt.toMillis() - now) }}</span>
                <span v-else class="icon-inline text-body-secondary px-1" title="No deadline" aria-label="No deadline"><i class="bi bi-infinity"></i></span>
                <LiveBadge />
              </RouterLink>
              <li v-if="!openMenus.length" class="list-group-item text-body-secondary small py-3">
                Nothing open right now. Start a new menu, or reopen a closed one.
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h2 class="section-head">
            <span class="me-auto">Closed · {{ closedMenus.length }}</span>
            <span v-if="unpaidCount" class="section-aside text-warning-emphasis"><i class="bi bi-cash-coin me-1"></i>{{ plural(unpaidCount, 'order') }} not paid yet</span>
          </h2>
          <div>
            <ul class="list-group list-flat">
              <RouterLink
                v-for="m in closedMenus"
                :key="m.id"
                :to="{ name: 'menu', params: { id: m.id } }"
                class="list-group-item list-group-item-action d-flex flex-wrap align-items-center gap-2 py-3"
              >
                <div class="me-auto">
                  <div class="fw-semibold">
                    {{ m.title }}
                    <i v-if="m.visibility === 'private'" class="bi bi-lock-fill text-body-secondary small ms-1" title="Private"></i>
                  </div>
                  <div class="small text-body-secondary">
                    <!-- Deadline passed: it closed then. Otherwise the creator closed it by hand. -->
                    <template v-if="m.closesAt && m.closesAt.toMillis() <= now">Closed {{ formatWhen(m.closesAt.toDate()) }}</template>
                    <template v-else-if="m.updatedAt">Closed {{ formatWhen(m.updatedAt.toDate()) }}</template>
                    <template v-else>Closed</template>
                    <template v-if="stats[m.id]?.count"> · {{ formatMoney(stats[m.id].totalCents) }}</template>
                  </div>
                </div>
                <template v-if="stats[m.id]">
                  <span v-if="!stats[m.id].count" class="badge bg-body-secondary text-body-secondary border">No orders</span>
                  <span
                    v-else-if="stats[m.id].paid === stats[m.id].count"
                    class="badge bg-success-subtle text-success-emphasis border border-success-subtle"
                  ><i class="bi bi-check2-all me-1"></i>All paid</span>
                  <span v-else class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                    <i class="bi bi-cash-coin me-1"></i>{{ stats[m.id].paid }}/{{ stats[m.id].count }} paid
                  </span>
                </template>
              </RouterLink>
              <li v-if="!closedMenus.length" class="list-group-item text-body-secondary small py-3">Closed menus show up here, so you can track who has paid.</li>
            </ul>
          </div>
        </section>
      </template>
    </div>

    <!-- ===== Templates tab ===== -->
    <div v-else role="tabpanel">
      <div v-if="!loaded.templates" class="text-center py-5"><div class="spinner-border text-primary"></div></div>

      <div v-else-if="!templates.length" class="empty-state">
        <i class="bi bi-bookmark-plus fs-1 text-body-secondary"></i>
        <p class="mt-2 mb-1">No templates yet.</p>
        <p class="small text-body-secondary mb-0">
          Open one of your menus and press <strong>Save as template</strong>, or tick
          <strong>Also save as a template</strong> when creating a menu.
        </p>
      </div>

      <div v-else>
        <ul class="list-group list-flat">
          <li v-for="t in templatesSorted" :key="t.id" class="list-group-item d-flex align-items-center gap-2 py-3">
            <div class="me-auto">
              <div class="fw-semibold">
                {{ t.title }}
                <i v-if="t.visibility === 'private'" class="bi bi-lock-fill text-body-secondary small ms-1" title="Private"></i>
              </div>
              <div class="small text-body-secondary text-truncate" style="max-width: 32rem">
                {{ plural(t.items.length, 'item') }}<template v-if="t.items.length">: {{ t.items.map((i) => i.name).join(', ') }}</template>
              </div>
            </div>
            <RouterLink :to="{ name: 'menu-new', query: { template: t.id } }" class="btn btn-sm btn-primary">
              <i class="bi bi-plus-lg me-1"></i>Use
            </RouterLink>
            <button class="btn btn-sm btn-link link-danger" title="Delete template" :aria-label="`Delete template ${t.title}`" @click="removeTemplate(t)">
              <i class="bi bi-trash"></i>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
