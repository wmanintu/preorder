<script setup>
import { ref, watch } from 'vue'
import { useConfirmStore } from '../stores/confirm'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const store = useConfirmStore()

// The question on screen. Kept after the answer, so the text doesn't vanish while the dialog fades out.
const shown = ref(null)
watch(
  () => store.current,
  (current) => current && (shown.value = current),
  { immediate: true },
)

// Enter answers yes straight away, as with the browser's own confirm().
const confirmButton = ref(null)
function focusConfirm(event) {
  event.preventDefault()
  confirmButton.value?.$el?.focus()
}
</script>

<template>
  <!-- Escape, the X and a click outside all mean "cancel". -->
  <Dialog :open="!!store.current" @update:open="(open) => !open && store.answer(false)">
    <DialogContent v-if="shown" close-label="Cancel" :aria-describedby="shown.body ? undefined : ''" @open-auto-focus="focusConfirm">
      <DialogHeader>
        <DialogTitle>{{ shown.title }}</DialogTitle>
        <DialogDescription v-if="shown.body">{{ shown.body }}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" @click="store.answer(false)">{{ shown.cancelText }}</Button>
        <Button ref="confirmButton" :variant="shown.variant === 'danger' ? 'destructive' : 'default'" @click="store.answer(true)">
          {{ shown.confirmText }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
