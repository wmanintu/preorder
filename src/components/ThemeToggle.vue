<script setup>
import { computed } from 'vue'
import { useThemeStore } from '../stores/theme'

// One click switches light <-> dark. Until then the theme follows the device (auto).
// The icon shows what a click switches to.
const theme = useThemeStore()
const next = computed(() => (theme.resolved === 'dark' ? 'light' : 'dark'))
const label = computed(() => `Switch to ${next.value} theme`)
</script>

<template>
  <button type="button" class="btn btn-link theme-icon p-0 lh-1 border-0" :aria-label="label" :title="label" @click="theme.toggle()">
    <i class="bi" :class="next === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill'"></i>
  </button>
</template>

<style scoped>
/* Just the icon: no outline, no fill. Same color as the nav links. */
.theme-icon {
  min-width: 2.75rem; /* finger-sized tap area */
  min-height: 2.75rem;
  color: var(--bs-nav-link-color, var(--bs-secondary-color));
  font-size: 1.1rem;
  text-decoration: none;
}
.theme-icon:hover {
  color: var(--bs-emphasis-color);
}
</style>
