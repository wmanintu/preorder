<script setup>
import { nextTick, onUnmounted, ref, watch } from 'vue'
import { useConfirmStore } from '../stores/confirm'

const store = useConfirmStore()
const confirmButton = ref(null)
let returnFocusTo = null

function onKeydown(event) {
  if (event.key === 'Escape') store.answer(false)
}

watch(
  () => store.current,
  async (open, wasOpen) => {
    if (open && !wasOpen) {
      returnFocusTo = document.activeElement
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      confirmButton.value?.focus()
    } else if (!open && wasOpen) {
      document.removeEventListener('keydown', onKeydown)
      returnFocusTo?.focus?.()
    }
  },
)
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <template v-if="store.current">
    <div
      class="modal d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      @click.self="store.answer(false)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content shadow">
          <div class="modal-header">
            <h2 id="confirm-title" class="modal-title h5">{{ store.current.title }}</h2>
            <button type="button" class="btn-close" aria-label="Cancel" @click="store.answer(false)"></button>
          </div>
          <div v-if="store.current.body" class="modal-body">{{ store.current.body }}</div>
          <div class="modal-footer">
            <button type="button" class="btn btn-link link-secondary text-decoration-none" @click="store.answer(false)">
              {{ store.current.cancelText }}
            </button>
            <button ref="confirmButton" type="button" class="btn" :class="`btn-${store.current.variant}`" @click="store.answer(true)">
              {{ store.current.confirmText }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop show"></div>
  </template>
</template>
