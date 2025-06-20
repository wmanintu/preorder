<template>
  <v-btn
    :icon="currentThemeIcon"
    @click="toggleTheme"
    variant="text"
    size="small"
    rounded="pill"
    class="theme-toggle-btn"
    :title="isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'"
    :aria-label="isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'"
  ></v-btn>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { useTheme } from 'vuetify'

export default {
  setup() {
    const theme = useTheme()
    const isDarkTheme = ref(false)

    // Computed property for current theme icon
    const currentThemeIcon = computed(() => {
      return isDarkTheme.value ? 'mdi-weather-night' : 'mdi-weather-sunny'
    })

    // Initialize theme from localStorage or default to light
    const initializeTheme = () => {
      const savedTheme = localStorage.getItem('theme')

      if (savedTheme === 'dark') {
        isDarkTheme.value = true
      } else if (savedTheme === 'light') {
        isDarkTheme.value = false
      } else {
        // Default to light if no saved preference
        isDarkTheme.value = false
        localStorage.setItem('theme', 'light')
      }

      applyTheme()
    }

    // Apply theme based on isDarkTheme state
    const applyTheme = () => {
      theme.global.name.value = isDarkTheme.value ? 'dark' : 'light'
    }

    // Toggle between light and dark themes
    const toggleTheme = () => {
      isDarkTheme.value = !isDarkTheme.value
      const newTheme = isDarkTheme.value ? 'dark' : 'light'
      localStorage.setItem('theme', newTheme)
      applyTheme()
    }
    
    onMounted(() => {
      initializeTheme()
    })

    return {
      isDarkTheme,
      currentThemeIcon,
      toggleTheme
    }
  }
}
</script>

<style scoped>
.theme-toggle-btn {
  transition: transform 0.3s ease-in-out;
}

.theme-toggle-btn:hover {
  transform: rotate(30deg);
}
</style>
