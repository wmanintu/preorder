<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onSnapshot, query, where } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'
import { templatesCol } from '../services/menus'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Bookmark, ChevronDown, ClipboardList, FilePlus, Plus, Settings } from '@lucide/vue'

// "New menu" split button: the main part starts a blank menu, the arrow lists your templates.
const authStore = useAuthStore()
const templates = ref([])
const unsub = onSnapshot(
  query(templatesCol(), where('ownerId', '==', authStore.user.uid)),
  (snap) => (templates.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
  () => {},
)
onUnmounted(unsub)

const sorted = computed(() => [...templates.value].sort((a, b) => a.title.localeCompare(b.title)))
</script>

<template>
  <div class="flex shrink-0" role="group" aria-label="New menu">
    <Button as-child class="rounded-r-none">
      <RouterLink :to="{ name: 'menu-new' }"><Plus />New menu</RouterLink>
    </Button>
    <DropdownMenu :modal="false">
      <DropdownMenuTrigger as-child>
        <Button size="icon" class="rounded-l-none border-l border-primary-foreground/25" aria-label="More ways to start a menu">
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-64">
        <DropdownMenuItem as-child>
          <RouterLink :to="{ name: 'menu-new' }"><FilePlus />Blank menu</RouterLink>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>From a template</DropdownMenuLabel>
        <DropdownMenuItem v-for="t in sorted" :key="t.id" as-child>
          <RouterLink :to="{ name: 'menu-new', query: { template: t.id } }">
            <Bookmark />
            <span class="mr-auto truncate">{{ t.title }}</span>
            <span class="text-xs whitespace-nowrap text-muted-foreground">{{ t.items.length }} item{{ t.items.length === 1 ? '' : 's' }}</span>
          </RouterLink>
        </DropdownMenuItem>
        <p v-if="!sorted.length" class="px-2.5 pb-2 text-sm text-muted-foreground">No templates yet. Save a menu as a template to reuse it.</p>
        <DropdownMenuSeparator />
        <DropdownMenuItem as-child>
          <RouterLink :to="{ name: 'my-menus' }"><ClipboardList />My menus</RouterLink>
        </DropdownMenuItem>
        <DropdownMenuItem as-child>
          <RouterLink :to="{ name: 'my-menus', query: { tab: 'templates' } }"><Settings />Manage templates</RouterLink>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
