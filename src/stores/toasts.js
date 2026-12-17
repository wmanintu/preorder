import { defineStore } from 'pinia'
import { ref } from 'vue'
import router from '../router'
import { showDesktopNotification } from '../utils/desktopNotifications'

const MAX_VISIBLE = 5

export const useToastsStore = defineStore('toasts', () => {
  const items = ref([])
  let seq = 0

  /**
   * title, body: text. variant: Bootstrap color (success, warning, danger, info, primary, secondary).
   * to: optional route to open on click. desktop: also show a system notification when the tab is hidden.
   */
  function push({ title, body = '', variant = 'primary', to = null, timeout = 8000, desktop = true }) {
    const id = ++seq
    items.value.push({ id, title, body, variant, to })
    if (items.value.length > MAX_VISIBLE) items.value.shift()
    if (timeout) setTimeout(() => dismiss(id), timeout)
    if (desktop) showDesktopNotification(title, body, to ? () => router.push(to) : null)
  }

  function dismiss(id) {
    items.value = items.value.filter((t) => t.id !== id)
  }

  return { items, push, dismiss }
})
