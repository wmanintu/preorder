<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import MenuCreator from '../components/MenuCreator.vue'
import { getTemplate, loadMenuWithItems, saveMenu, saveTemplate } from '../services/menus'
import { centsToInput, currencySymbol, pricePlaceholder, priceStep, toCents, toLocalInput } from '../utils/format'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ArrowDown, ArrowLeft, ArrowUp, CircleAlert, Copy, EllipsisVertical, Globe, Lock, Plus, TextAlignStart, Trash2 } from '@lucide/vue'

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
const visibilityChoices = [
  { value: 'public', label: 'Public', icon: Globe, hint: 'Everyone who uses the app.' },
  { value: 'private', label: 'Private', icon: Lock, hint: 'Only people you send the invite link to.' },
]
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

// The box is focused once the row's dropdown has closed (see keepFocus).
let focusNext = null
function showDescription(item) {
  item.showDescription = true
  focusNext = `item-desc-${item.key}`
}
// A closing dropdown gives focus back to its button. Send it to the new description box instead.
function keepFocus(event) {
  if (!focusNext) return
  event.preventDefault()
  document.getElementById(focusNext)?.focus()
  focusNext = null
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
  <div class="page pb-4 sm:pb-6">
    <div class="band mb-8 pt-2 pb-8">
      <Button as-child variant="ghost" size="sm" class="-ml-3">
        <RouterLink :to="backLink"><ArrowLeft />Back</RouterLink>
      </Button>
      <h1 class="display mt-3">{{ isEdit ? 'Edit menu' : 'New menu' }}</h1>
    </div>

    <div v-if="loading" class="flex flex-col gap-4" role="status" aria-label="Loading">
      <Skeleton class="h-11" />
      <Skeleton class="h-20" />
      <Skeleton class="mt-6 h-6 w-24" />
      <Skeleton v-for="n in 3" :key="n" class="h-11" />
    </div>
    <Alert v-else-if="loadError" variant="warning">
      <CircleAlert />
      <AlertDescription>{{ loadError }}</AlertDescription>
    </Alert>

    <form v-else novalidate @submit.prevent="submit">
      <Alert v-if="sourceLabel" variant="muted" role="status" class="mb-6">
        <Copy />
        <AlertDescription>{{ sourceLabel }}</AlertDescription>
      </Alert>

      <!-- 1. What is it -->
      <div class="grid gap-5">
        <div class="grid gap-2">
          <Label for="title">Menu title</Label>
          <Input id="title" v-model="form.title" />
        </div>
        <div class="grid gap-2">
          <Label for="description">Description (optional)</Label>
          <Textarea id="description" v-model="form.description" />
        </div>
      </div>

      <!-- 2. Items -->
      <section class="mt-10">
        <h2 class="section-title">Items</h2>
        <ul class="divide-y">
          <li v-for="(item, index) in form.items" :key="item.key" class="flex items-start gap-2 py-3">
            <div class="grid min-w-0 flex-1 gap-2">
              <div class="flex gap-2">
                <Input
                  :id="`item-name-${item.key}`"
                  v-model="item.name"
                  class="flex-1"
                  placeholder="Item name"
                  :aria-label="`Item ${index + 1} name`"
                />
                <InputGroup class="w-24 shrink-0 sm:w-32">
                  <InputGroupAddon aria-hidden="true">{{ currencySymbol }}</InputGroupAddon>
                  <InputGroupInput
                    v-model="item.price"
                    type="number"
                    :inputmode="priceStep === '1' ? 'numeric' : 'decimal'"
                    min="0"
                    :step="priceStep"
                    class="no-spin pl-1 text-right tabular-nums"
                    :placeholder="pricePlaceholder"
                    :aria-label="`Item ${index + 1} price`"
                  />
                </InputGroup>
              </div>
              <Input
                v-if="item.showDescription"
                :id="`item-desc-${item.key}`"
                v-model="item.description"
                placeholder="Description, e.g. extra spicy, no egg"
                :aria-label="`Item ${index + 1} description`"
              />
              <MenuCreator v-if="item.addedBy" :uid="item.addedBy" :size="16" prefix="Added by" class="text-xs" />
            </div>
            <DropdownMenu :modal="false">
              <DropdownMenuTrigger as-child>
                <Button type="button" variant="ghost" size="icon" class="-mr-3 text-muted-foreground md:mr-0" :aria-label="`More for item ${index + 1}`">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" @close-auto-focus="keepFocus">
                <DropdownMenuItem v-if="!item.showDescription" @select="showDescription(item)"><TextAlignStart />Add description</DropdownMenuItem>
                <DropdownMenuItem :disabled="index === 0" @select="moveItem(index, -1)"><ArrowUp />Move up</DropdownMenuItem>
                <DropdownMenuItem :disabled="index === form.items.length - 1" @select="moveItem(index, 1)"><ArrowDown />Move down</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" @select="removeItem(index)"><Trash2 />Remove</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
          <li v-if="!form.items.length" class="py-4 text-sm text-muted-foreground">No items yet.</li>
        </ul>
        <Button type="button" variant="outline" class="mt-1 w-full" @click="addItem"><Plus />Add item</Button>
      </section>

      <!-- 3. Settings: one row each, the control on the right -->
      <section class="mt-10">
        <h2 class="section-title mb-3">Settings</h2>
        <ul class="list-panel">
          <li class="p-4">
            <div id="visibility-label" class="mb-3 font-medium">Who can see it</div>
            <!-- Both choices explained up front, not only the one that's picked. -->
            <RadioGroup v-model="form.visibility" class="sm:grid-cols-2" aria-labelledby="visibility-label">
              <label
                v-for="v in visibilityChoices"
                :key="v.value"
                :for="`vis-${v.value}`"
                class="flex cursor-pointer items-start gap-3 border p-3 transition-colors hover:bg-accent/60 has-data-[state=checked]:border-brand-foreground has-data-[state=checked]:bg-brand has-data-[state=checked]:text-brand-foreground has-data-[state=checked]:[--input:#202020] has-data-[state=checked]:[--muted-foreground:#4a4a1c] has-data-[state=checked]:[--primary:#202020]"
              >
                <RadioGroupItem :id="`vis-${v.value}`" :value="v.value" class="mt-0.5" />
                <span>
                  <span class="flex items-center gap-1.5 text-sm font-medium"><component :is="v.icon" class="size-3.5" />{{ v.label }}</span>
                  <span class="text-sm text-muted-foreground">{{ v.hint }}</span>
                </span>
              </label>
            </RadioGroup>
            <p v-if="isEdit && originalVisibility === 'public' && form.visibility === 'private'" class="mt-3 text-sm text-warning">
              People who haven't joined with the invite link will no longer see this menu or their orders on it.
            </p>
          </li>

          <li class="p-4">
            <div class="flex items-center gap-4">
              <label class="flex-1" for="hasDeadline">
                <span class="block font-medium">Close automatically</span>
                <span class="text-sm text-muted-foreground">{{ form.hasDeadline ? 'Pre-orders stop at the time below.' : 'Off: stays open until you press Stop orders.' }}</span>
              </label>
              <Switch id="hasDeadline" v-model="form.hasDeadline" />
            </div>
            <Input
              v-if="form.hasDeadline"
              id="closesAt"
              v-model="form.closesAt"
              type="datetime-local"
              class="mt-3 sm:max-w-64"
              aria-label="Pre-orders close at"
            />
          </li>

          <li class="p-4">
            <div class="flex items-center gap-4">
              <label class="flex-1" for="friendsCanAddItems">
                <span class="block font-medium">Friends can add items</span>
                <span class="text-sm text-muted-foreground">For things you forgot. They can only change their own.</span>
              </label>
              <Switch id="friendsCanAddItems" v-model="form.friendsCanAddItems" />
            </div>
          </li>

          <li class="p-4">
            <div class="flex items-center gap-4">
              <label class="flex-1" for="alsoTemplate">
                <span class="block font-medium">Save as a template</span>
                <span class="text-sm text-muted-foreground">Reuse these items for a future menu.</span>
              </label>
              <Switch id="alsoTemplate" v-model="alsoTemplate" />
            </div>
          </li>
        </ul>
      </section>

      <!-- Stays in view, so a long menu can be saved from anywhere -->
      <div class="bottom-bar mt-8">
        <Alert v-if="error" variant="destructive" class="mb-3">
          <CircleAlert />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <div class="flex justify-end gap-2">
          <Button as-child variant="ghost"><RouterLink :to="backLink">Cancel</RouterLink></Button>
          <Button type="submit" class="flex-1 sm:flex-none" :disabled="saving">
            <Spinner v-if="saving" />{{ isEdit ? 'Save changes' : 'Create menu' }}
          </Button>
        </div>
      </div>
    </form>
  </div>
</template>
