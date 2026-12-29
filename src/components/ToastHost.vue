<script setup>
import { useRouter } from 'vue-router'
import { useToastsStore } from '../stores/toasts'
import { Button } from '@/components/ui/button'
import { Bell, CircleCheck, CircleX, Info, Lock, TriangleAlert, X } from '@lucide/vue'

const toasts = useToastsStore()
const router = useRouter()

const looks = {
  success: { icon: CircleCheck, color: 'text-success' },
  warning: { icon: TriangleAlert, color: 'text-warning' },
  danger: { icon: CircleX, color: 'text-destructive' },
  secondary: { icon: Lock, color: 'text-muted-foreground' },
  info: { icon: Info, color: 'text-foreground' },
  primary: { icon: Bell, color: 'text-primary' },
}
const lookOf = (toast) => looks[toast.variant] || looks.primary

function open(toast) {
  if (!toast.to) return
  router.push(toast.to)
  toasts.dismiss(toast.id)
}
</script>

<template>
  <!-- Under the top bar, so that stays clickable. The bottom of the screen belongs to the order bar. -->
  <div
    class="pointer-events-none fixed inset-x-0 top-16 z-40 flex flex-col items-center gap-2 p-3 sm:left-auto sm:w-96 sm:items-end"
    aria-live="polite"
    aria-atomic="false"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="-translate-y-3 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="-translate-y-3 opacity-0"
    >
      <div
        v-for="t in toasts.items"
        :key="t.id"
        class="pointer-events-auto flex w-full max-w-md items-start gap-3 border bg-popover py-1 pr-1 pl-4 text-sm text-popover-foreground shadow-hard-sm"
        role="status"
      >
        <component :is="lookOf(t).icon" class="mt-3 size-4 shrink-0" :class="lookOf(t).color" aria-hidden="true" />
        <div class="min-w-0 flex-1 py-2.5">
          <p class="font-medium wrap-break-word">{{ t.title }}</p>
          <p v-if="t.body" class="mt-0.5 wrap-break-word text-muted-foreground">{{ t.body }}</p>
          <Button v-if="t.to" size="sm" variant="outline" class="mt-2" @click="open(t)">Open menu</Button>
        </div>
        <Button variant="ghost" size="icon" class="text-muted-foreground" aria-label="Dismiss" @click="toasts.dismiss(t.id)"><X /></Button>
      </div>
    </TransitionGroup>
  </div>
</template>
