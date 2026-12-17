<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onSnapshot, query, where } from 'firebase/firestore'
import { useAuthStore } from '../stores/auth'
import { templatesCol } from '../services/menus'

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
  <div class="btn-group">
    <RouterLink :to="{ name: 'menu-new' }" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>New menu</RouterLink>
    <button
      type="button"
      class="btn btn-primary dropdown-toggle dropdown-toggle-split"
      data-bs-toggle="dropdown"
      aria-expanded="false"
      aria-label="More ways to start a menu"
    ></button>
    <ul class="dropdown-menu dropdown-menu-end" style="min-width: 15rem">
      <li>
        <RouterLink :to="{ name: 'menu-new' }" class="dropdown-item"><i class="bi bi-file-earmark-plus me-2"></i>Blank menu</RouterLink>
      </li>
      <li><hr class="dropdown-divider" /></li>
      <li><h6 class="dropdown-header">From a template</h6></li>
      <li v-for="t in sorted" :key="t.id">
        <RouterLink :to="{ name: 'menu-new', query: { template: t.id } }" class="dropdown-item d-flex align-items-center gap-2">
          <i class="bi bi-bookmark"></i>
          <span class="me-auto text-truncate">{{ t.title }}</span>
          <small class="text-body-secondary text-nowrap">{{ t.items.length }} item{{ t.items.length === 1 ? '' : 's' }}</small>
        </RouterLink>
      </li>
      <li v-if="!sorted.length"><span class="dropdown-item-text small text-body-secondary">No templates yet. Save a menu as a template to reuse it.</span></li>
      <li><hr class="dropdown-divider" /></li>
      <li>
        <RouterLink :to="{ name: 'my-menus' }" class="dropdown-item small">
          <i class="bi bi-journal-text me-2"></i>My menus
        </RouterLink>
      </li>
      <li>
        <RouterLink :to="{ name: 'my-menus', query: { tab: 'templates' } }" class="dropdown-item small">
          <i class="bi bi-gear me-2"></i>Manage templates
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
