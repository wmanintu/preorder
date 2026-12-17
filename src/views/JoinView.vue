<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastsStore } from '../stores/toasts'
import { joinMenu } from '../services/menus'

const props = defineProps({ id: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toasts = useToastsStore()
const error = ref('')

onMounted(async () => {
  const code = typeof route.query.code === 'string' ? route.query.code : ''
  if (!code) {
    error.value = 'This invite link is incomplete. Ask for the link again.'
    return
  }
  try {
    await joinMenu(props.id, authStore.user.uid, code)
    toasts.push({ title: "You're in!", body: 'You can now order from this menu.', variant: 'success', timeout: 4000, desktop: false })
    router.replace({ name: 'menu', params: { id: props.id } })
  } catch (err) {
    error.value =
      err.code === 'permission-denied'
        ? 'This invite link is no longer valid. Ask the person who made the menu for a new one.'
        : err.message
  }
})
</script>

<template>
  <div class="container py-5 text-center" style="max-width: 480px">
    <template v-if="!error">
      <div class="spinner-border text-primary mb-3"></div>
      <p>Joining the menu…</p>
    </template>
    <template v-else>
      <i class="bi bi-lock text-body-secondary" style="font-size: 2.5rem"></i>
      <h1 class="h5 mt-2">Can't join this menu</h1>
      <p class="text-body-secondary">{{ error }}</p>
      <RouterLink :to="{ name: 'home' }" class="btn btn-primary">Go home</RouterLink>
    </template>
  </div>
</template>
