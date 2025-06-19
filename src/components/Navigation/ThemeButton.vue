<template>
  <v-select
    v-model="selectedTheme"
    :items="themeOptions"
    item-title="label"
    item-value="value"
    @update:model-value="handleThemeChange"
    hide-details
    density="compact"
    variant="outlined"
  >
    <template v-slot:selection="{ item }">
      <v-icon :icon="item.raw.icon" size="small" />
    </template>
    <template v-slot:item="{ props, item }">
      <v-list-item v-bind="props" :title="item.title">
        <template v-slot:prepend>
          <v-icon :icon="item.raw.icon" size="small" />
        </template>
      </v-list-item>
    </template>
  </v-select>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { useTheme } from 'vuetify'

export default {
  setup() {
    const theme = useTheme()
    const selectedTheme = ref('device')

    const themeOptions = [
      {
        label: 'Light Theme',
        value: 'light',
        icon: 'mdi-weather-sunny',
      },
      {
        label: 'Dark Theme',
        value: 'dark',
        icon: 'mdi-weather-night',
      },
      {
        label: 'Device Default',
        value: 'device',
        icon: 'mdi-theme-light-dark',
      },
    ]

    // Computed property for current theme icon
    const currentThemeIcon = computed(() => {
      const option = themeOptions.find(opt => opt.value === selectedTheme.value)
      return option ? option.icon : 'mdi-theme-light-dark'
    })

    // Initialize theme from localStorage or default to device
    const initializeTheme = () => {
      const savedTheme = localStorage.getItem('theme')

      if (savedTheme && ['light', 'dark', 'device'].includes(savedTheme)) {
        selectedTheme.value = savedTheme
      } else {
        selectedTheme.value = 'device'
        localStorage.setItem('theme', 'device')
      }

      applyTheme()
    }

    // Apply theme based on selection
    const applyTheme = () => {
      let actualTheme = selectedTheme.value

      if (selectedTheme.value === 'device') {
        // Use system preference
        actualTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
      }

      theme.global.name.value = actualTheme
    }

    // Handle theme change
    const handleThemeChange = newTheme => {
      selectedTheme.value = newTheme
      localStorage.setItem('theme', newTheme)
      applyTheme()
    }

    // Listen for system theme changes when device default is selected
    const setupSystemThemeListener = () => {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

      const handleSystemThemeChange = () => {
        if (selectedTheme.value === 'device') {
          applyTheme()
        }
      }

      // Modern browsers
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleSystemThemeChange)
      } else {
        // Fallback for older browsers
        mediaQuery.addListener(handleSystemThemeChange)
      }
    }

    onMounted(() => {
      initializeTheme()
      setupSystemThemeListener()
    })

    return {
      selectedTheme,
      themeOptions,
      currentThemeIcon,
      handleThemeChange,
    }
  },
}
</script>

<style scoped></style>
