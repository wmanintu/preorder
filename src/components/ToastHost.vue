<script setup>
import { useRouter } from 'vue-router'
import { useToastsStore } from '../stores/toasts'

const toasts = useToastsStore()
const router = useRouter()

const icons = {
  success: 'bi-check-circle-fill',
  warning: 'bi-exclamation-triangle-fill',
  danger: 'bi-x-octagon-fill',
  secondary: 'bi-lock-fill',
  info: 'bi-info-circle-fill',
  primary: 'bi-bell-fill',
}

function open(toast) {
  if (!toast.to) return
  router.push(toast.to)
  toasts.dismiss(toast.id)
}
</script>

<template>
  <div class="toast-container position-fixed bottom-0 end-0 p-3" style="z-index: 1100" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast-slide">
      <div
        v-for="t in toasts.items"
        :key="t.id"
        class="toast show border-0 shadow"
        role="status"
      >
        <div class="toast-header">
          <i class="bi me-2" :class="[icons[t.variant] || icons.primary, `text-${t.variant}`]"></i>
          <strong class="me-auto">{{ t.title }}</strong>
          <button type="button" class="btn-close" aria-label="Dismiss" @click="toasts.dismiss(t.id)"></button>
        </div>
        <div v-if="t.body || t.to" class="toast-body">
          {{ t.body }}
          <div v-if="t.to" class="mt-2">
            <button type="button" class="btn btn-sm btn-primary" @click="open(t)">Open menu</button>
          </div>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.25s ease;
}
.toast-slide-enter-from,
.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
