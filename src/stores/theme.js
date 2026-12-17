import { defineStore } from 'pinia'
import { computed, ref, watchEffect } from 'vue'

// Keep in sync with the inline script in index.html (it applies the theme before the app loads).
const STORAGE_KEY = 'preorder:theme'
const MODES = ['light', 'dark', 'auto']

function savedMode() {
  const value = localStorage.getItem(STORAGE_KEY)
  return MODES.includes(value) ? value : 'auto'
}

/** Light / dark / auto (follow the device). Starts on auto until the person picks one,
 * then their pick is saved in localStorage. Uses Bootstrap 5.3's data-bs-theme attribute. */
export const useThemeStore = defineStore('theme', () => {
  const mode = ref(savedMode())

  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(media.matches)
  media.addEventListener('change', (event) => (systemDark.value = event.matches))

  const resolved = computed(() => (mode.value === 'auto' ? (systemDark.value ? 'dark' : 'light') : mode.value))

  watchEffect(() => document.documentElement.setAttribute('data-bs-theme', resolved.value))

  function setMode(value) {
    if (!MODES.includes(value)) return
    mode.value = value
    localStorage.setItem(STORAGE_KEY, value)
  }

  /** One click: switch to the other theme, and remember it from now on. */
  function toggle() {
    setMode(resolved.value === 'dark' ? 'light' : 'dark')
  }

  return { mode, resolved, setMode, toggle }
})
