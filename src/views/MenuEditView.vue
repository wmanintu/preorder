<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import MenuCreator from '../components/MenuCreator.vue'
import { getTemplate, loadMenuWithItems, saveMenu, saveTemplate } from '../services/menus'
import { centsToInput, currencySymbol, pricePlaceholder, priceStep, toCents, toLocalInput } from '../utils/format'

const props = defineProps({ id: { type: String, default: null } })
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const isEdit = computed(() => !!props.id)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const loadError = ref('')
const sourceLabel = ref('')
const alsoTemplate = ref(false)

// No closing time by default: the menu stays open until the owner presses "Stop orders".
const form = reactive({
  title: '',
  description: '',
  hasDeadline: false,
  closesAt: defaultDeadline(),
  visibility: 'public',
  friendsCanAddItems: true, // friends may add items you forgot
  items: [],
})
const originalVisibility = ref('public')
const removedItemIds = []
let keySeq = 0

function defaultDeadline() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(12, 0, 0, 0)
  return toLocalInput(d)
}

function newItem(src = {}, keepId = false) {
  return {
    key: ++keySeq,
    id: keepId ? src.id : null,
    name: src.name || '',
    description: src.description || '',
    price: centsToInput(src.priceCents),
    addedBy: keepId ? src.addedBy || null : null, // shown only; a friend added this item
    showDescription: !!src.description, // the description box appears only when there is one, or on request
  }
}

function fill(src, keepIds) {
  form.title = src.title || ''
  form.description = src.description || ''
  form.visibility = src.visibility === 'private' ? 'private' : 'public'
  form.friendsCanAddItems = src.friendsCanAddItems !== false
  form.items = (src.items || []).map((it) => newItem(it, keepIds))
  if (!form.items.length) form.items.push(newItem())
}

onMounted(async () => {
  try {
    if (props.id) {
      const menu = await loadMenuWithItems(props.id)
      if (!menu || menu.ownerId !== authStore.user.uid) {
        loadError.value = 'Only the menu owner can edit this menu.'
        return
      }
      fill(menu, true)
      form.hasDeadline = !!menu.closesAt
      if (menu.closesAt) form.closesAt = toLocalInput(menu.closesAt.toDate())
      originalVisibility.value = form.visibility
    } else if (route.query.template) {
      const t = await getTemplate(String(route.query.template))
      if (!t) throw new Error('Template not found.')
      fill(t, false)
      sourceLabel.value = `Started from template "${t.title}".`
    } else if (route.query.from) {
      const m = await loadMenuWithItems(String(route.query.from))
      if (!m) throw new Error('Menu to copy not found.')
      fill(m, false)
      sourceLabel.value = `Copied from "${m.title}".`
    } else {
      form.items.push(newItem())
    }
  } catch (err) {
    loadError.value = err.message
  } finally {
    loading.value = false
  }
})

// Add a row and put the cursor in its name box.
async function addItem() {
  form.items.push(newItem())
  await nextTick()
  document.getElementById(`item-name-${form.items.at(-1).key}`)?.focus()
}

async function showDescription(item) {
  item.showDescription = true
  await nextTick()
  document.getElementById(`item-desc-${item.key}`)?.focus()
}

const backLink = computed(() => (isEdit.value ? { name: 'menu', params: { id: props.id } } : { name: 'home' }))

function removeItem(index) {
  const [item] = form.items.splice(index, 1)
  if (item.id) removedItemIds.push(item.id)
}

function moveItem(index, delta) {
  const target = index + delta
  if (target < 0 || target >= form.items.length) return
  const [item] = form.items.splice(index, 1)
  form.items.splice(target, 0, item)
}

function validate() {
  if (!form.title.trim()) return 'Give the menu a title.'
  if (!form.items.length) return 'Add at least one item.'
  for (const [i, it] of form.items.entries()) {
    if (!it.name.trim()) return `Item ${i + 1} needs a name.`
    const cents = toCents(it.price)
    if (!Number.isFinite(cents) || cents < 0) return `Item "${it.name}" needs a valid price.`
  }
  if (form.hasDeadline) {
    const closes = new Date(form.closesAt)
    if (Number.isNaN(closes.getTime())) return 'Pick when pre-orders close.'
    if (closes.getTime() <= Date.now()) return 'The closing time must be in the future.'
  }
  return ''
}

async function submit() {
  error.value = validate()
  if (error.value) return
  saving.value = true
  try {
    const items = form.items.map((it) => ({
      id: it.id,
      name: it.name.trim(),
      description: it.description.trim(),
      priceCents: toCents(it.price),
    }))
    const payload = {
      menuId: props.id,
      ownerId: authStore.user.uid,
      title: form.title.trim(),
      description: form.description.trim(),
      visibility: form.visibility,
      friendsCanAddItems: form.friendsCanAddItems,
      closesAt: form.hasDeadline ? new Date(form.closesAt) : null,
      items,
      removedItemIds,
    }
    const menuId = await saveMenu(payload)
    if (alsoTemplate.value) await saveTemplate(payload)
    router.push({ name: 'menu', params: { id: menuId } })
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="container py-4" style="max-width: 720px">
    <RouterLink :to="backLink" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> Back</RouterLink>
    <h1 class="h3 mt-3 mb-4">{{ isEdit ? 'Edit menu' : 'New menu' }}</h1>

    <div v-if="loading" class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    <div v-else-if="loadError" class="alert alert-warning">{{ loadError }}</div>

    <form v-else novalidate @submit.prevent="submit">
      <div v-if="sourceLabel" class="alert alert-info py-2 small"><i class="bi bi-files me-1"></i>{{ sourceLabel }}</div>

      <!-- 1. What is it -->
      <div class="form-floating mb-3">
        <input id="title" v-model="form.title" class="form-control form-control-lg" placeholder="Title" />
        <label for="title">Menu title</label>
      </div>
      <div class="form-floating mb-5">
        <textarea id="description" v-model="form.description" class="form-control" placeholder="Description" style="height: 5rem"></textarea>
        <label for="description">Description (optional)</label>
      </div>

      <!-- 2. Items -->
      <section class="mb-5">
        <h2 class="section-head">Items</h2>
        <ul class="list-group list-flat">
          <li v-for="(item, index) in form.items" :key="item.key" class="list-group-item py-3">
            <div class="d-flex gap-2 align-items-start">
              <div class="flex-grow-1" style="min-width: 0">
                <input
                  :id="`item-name-${item.key}`"
                  v-model="item.name"
                  class="form-control"
                  placeholder="Item name"
                  :aria-label="`Item ${index + 1} name`"
                />
                <input
                  v-if="item.showDescription"
                  :id="`item-desc-${item.key}`"
                  v-model="item.description"
                  class="form-control form-control-sm mt-2"
                  placeholder="Description, e.g. extra spicy, no egg"
                  :aria-label="`Item ${index + 1} description`"
                />
                <div v-if="item.addedBy" class="small mt-1" style="font-size: 0.8rem">
                  <MenuCreator :uid="item.addedBy" :size="16" prefix="Added by" />
                </div>
              </div>
              <div class="input-group flex-nowrap" style="width: 9rem">
                <span class="input-group-text">{{ currencySymbol }}</span>
                <input
                  v-model="item.price"
                  type="number"
                  :inputmode="priceStep === '1' ? 'numeric' : 'decimal'"
                  min="0"
                  :step="priceStep"
                  class="form-control text-end no-spin"
                  :placeholder="pricePlaceholder"
                  :aria-label="`Item ${index + 1} price`"
                />
              </div>
              <div class="dropdown">
                <button
                  type="button"
                  class="btn btn-link link-secondary px-2"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                  :aria-label="`More for item ${index + 1}`"
                >
                  <i class="bi bi-three-dots-vertical"></i>
                </button>
                <ul class="dropdown-menu dropdown-menu-end">
                  <li v-if="!item.showDescription">
                    <button type="button" class="dropdown-item" @click="showDescription(item)"><i class="bi bi-text-left me-2"></i>Add description</button>
                  </li>
                  <li>
                    <button type="button" class="dropdown-item" :disabled="index === 0" @click="moveItem(index, -1)"><i class="bi bi-arrow-up me-2"></i>Move up</button>
                  </li>
                  <li>
                    <button type="button" class="dropdown-item" :disabled="index === form.items.length - 1" @click="moveItem(index, 1)"><i class="bi bi-arrow-down me-2"></i>Move down</button>
                  </li>
                  <li><hr class="dropdown-divider" /></li>
                  <li>
                    <button type="button" class="dropdown-item text-danger" @click="removeItem(index)"><i class="bi bi-trash me-2"></i>Remove</button>
                  </li>
                </ul>
              </div>
            </div>
          </li>
          <li v-if="!form.items.length" class="list-group-item text-body-secondary small py-3">No items yet.</li>
        </ul>
        <button type="button" class="btn btn-link text-decoration-none px-0 mt-2" @click="addItem"><i class="bi bi-plus-circle me-1"></i>Add item</button>
      </section>

      <!-- 3. Settings: one row each, the control on the right -->
      <section class="mb-4">
        <h2 class="section-head">Settings</h2>
        <ul class="list-group list-flat">
          <li class="list-group-item py-3">
            <div class="d-flex align-items-center gap-3">
              <div class="me-auto">
                <div class="fw-medium">Who can see it</div>
                <div class="small text-body-secondary">
                  {{ form.visibility === 'public' ? 'Everyone who uses the app.' : 'Only people you send the invite link to.' }}
                </div>
              </div>
              <div class="btn-group btn-group-sm flex-shrink-0" role="group" aria-label="Who can see it">
                <input id="vis-public" v-model="form.visibility" type="radio" class="btn-check" value="public" autocomplete="off" />
                <label class="btn btn-outline-secondary" for="vis-public"><i class="bi bi-globe2 me-1"></i>Public</label>
                <input id="vis-private" v-model="form.visibility" type="radio" class="btn-check" value="private" autocomplete="off" />
                <label class="btn btn-outline-secondary" for="vis-private"><i class="bi bi-lock me-1"></i>Private</label>
              </div>
            </div>
            <div v-if="isEdit && originalVisibility === 'public' && form.visibility === 'private'" class="small text-warning-emphasis mt-2">
              People who haven't joined with the invite link will no longer see this menu or their orders on it.
            </div>
          </li>

          <li class="list-group-item py-3">
            <div class="d-flex align-items-center gap-3">
              <label class="me-auto" for="hasDeadline">
                <span class="fw-medium d-block">Close automatically</span>
                <span class="small text-body-secondary">
                  {{ form.hasDeadline ? 'Pre-orders stop at the time below.' : 'Off: stays open until you press Stop orders.' }}
                </span>
              </label>
              <div class="form-check form-switch fs-5 mb-0">
                <input id="hasDeadline" v-model="form.hasDeadline" class="form-check-input" type="checkbox" role="switch" />
              </div>
            </div>
            <input
              v-if="form.hasDeadline"
              id="closesAt"
              v-model="form.closesAt"
              type="datetime-local"
              class="form-control mt-2"
              style="max-width: 16rem"
              aria-label="Pre-orders close at"
            />
          </li>

          <li class="list-group-item py-3">
            <div class="d-flex align-items-center gap-3">
              <label class="me-auto" for="friendsCanAddItems">
                <span class="fw-medium d-block">Friends can add items</span>
                <span class="small text-body-secondary">For things you forgot. They can only change their own.</span>
              </label>
              <div class="form-check form-switch fs-5 mb-0">
                <input id="friendsCanAddItems" v-model="form.friendsCanAddItems" class="form-check-input" type="checkbox" role="switch" />
              </div>
            </div>
          </li>

          <li class="list-group-item py-3">
            <div class="d-flex align-items-center gap-3">
              <label class="me-auto" for="alsoTemplate">
                <span class="fw-medium d-block">Save as a template</span>
                <span class="small text-body-secondary">Reuse these items for a future menu.</span>
              </label>
              <div class="form-check form-switch fs-5 mb-0">
                <input id="alsoTemplate" v-model="alsoTemplate" class="form-check-input" type="checkbox" role="switch" />
              </div>
            </div>
          </li>
        </ul>
      </section>

      <div v-if="error" class="alert alert-danger py-2">{{ error }}</div>

      <div class="d-flex justify-content-end gap-2">
        <RouterLink :to="backLink" class="btn btn-link link-secondary text-decoration-none">Cancel</RouterLink>
        <button type="submit" class="btn btn-primary px-4" :disabled="saving">
          <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
          {{ isEdit ? 'Save changes' : 'Create menu' }}
        </button>
      </div>
    </form>
  </div>
</template>
