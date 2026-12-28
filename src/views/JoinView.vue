<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastsStore } from '../stores/toasts'
import { joinMenu } from '../services/menus'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { Lock } from '@lucide/vue'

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
  <div class="page py-12">
    <p v-if="!error" class="flex items-center justify-center gap-3 py-10 text-muted-foreground">
      <Spinner class="size-5" />Joining the menu…
    </p>
    <Empty v-else class="border-none">
      <EmptyHeader>
        <EmptyMedia><Lock /></EmptyMedia>
        <EmptyTitle><h1 class="text-xl font-semibold">Can't join this menu</h1></EmptyTitle>
        <EmptyDescription>{{ error }}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button as-child><RouterLink :to="{ name: 'home' }">Go home</RouterLink></Button>
      </EmptyContent>
    </Empty>
  </div>
</template>
