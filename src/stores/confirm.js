import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * In-app "Are you sure?" dialog, used instead of window.confirm()
 * (which some embedded browsers and in-app web views silently answer with "Cancel").
 *
 *   const confirmDialog = useConfirmStore()
 *   if (!(await confirmDialog.ask({ title: 'Delete?', body: '…', confirmText: 'Delete', variant: 'danger' }))) return
 */
export const useConfirmStore = defineStore('confirm', () => {
  const current = ref(null) // { title, body, confirmText, cancelText, variant }
  let resolver = null

  function ask({ title, body = '', confirmText = 'OK', cancelText = 'Cancel', variant = 'primary' }) {
    answer(false) // a newer question replaces an open one
    current.value = { title, body, confirmText, cancelText, variant }
    return new Promise((resolve) => (resolver = resolve))
  }

  function answer(value) {
    resolver?.(value)
    resolver = null
    current.value = null
  }

  return { current, ask, answer }
})
