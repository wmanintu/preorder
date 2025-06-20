<template>
  <v-app-bar app>
    <!-- User Welcome Section at Start -->
    <div class="d-flex align-center pa-2 px-4">
      <v-avatar size="40" class="mr-3">
        <span class="text-h6">{{ user?.displayName?.charAt(0) || 'U' }}</span>
      </v-avatar>

      <div>
        <div class="text-body-2 text-medium-emphasis d-none d-sm-block">
          Hello 👋,
        </div>
        <div class="text-subtitle-1 font-weight-medium">
          {{ user?.displayName || 'User' }}
        </div>
      </div>
    </div>

    <v-spacer></v-spacer>

    <!-- Controls Section at End -->
    <div class="d-flex align-center pa-2 px-4 ga-2">
      <!-- Theme Toggle -->
      <v-switch
        v-model="isDark"
        @update:model-value="toggleTheme"
        :prepend-icon="isDark ? 'mdi-weather-night' : 'mdi-weather-sunny'"
        hide-details
        class="mr-4 flex-shrink-0"
        density="compact"
        color="primary"
      ></v-switch>

      <!-- Sign Out Button -->
      <v-btn
        @click="handleSignOut"
        :loading="signOutLoading"
        :disabled="signOutLoading"
        variant="text"
        prepend-icon="mdi-logout"
        class="flex-shrink-0 d-none d-sm-flex"
      >
        {{ signOutLoading ? 'Signing Out...' : 'Sign Out' }}
      </v-btn>

      <!-- Sign Out Button (Mobile - Icon Only) -->
      <v-btn
        @click="handleSignOut"
        :loading="signOutLoading"
        :disabled="signOutLoading"
        variant="text"
        icon="mdi-logout"
        class="flex-shrink-0 d-sm-none"
        size="small"
      >
      </v-btn>
    </div>
  </v-app-bar>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { useTheme } from 'vuetify'
import { useStore } from 'vuex'
import { auth } from '../config/firebase'
import { signOut } from 'firebase/auth'

export default {
  name: 'Navigation',
  setup() {
    const theme = useTheme()
    const store = useStore()
    const isDark = ref(false)
    const signOutLoading = ref(false)

    // Get user from Vuex store using computed
    const user = computed(() => store.getters['Users/getUser'])

    // Initialize theme from localStorage or system preference
    const initializeTheme = () => {
      const savedTheme = localStorage.getItem('theme')
      if (savedTheme) {
        isDark.value = savedTheme === 'dark'
      } else {
        // Check system preference
        isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
        // Save the initial preference
        localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
      }
      applyTheme()
    }

    // Apply theme to Vuetify
    const applyTheme = () => {
      theme.global.name.value = isDark.value ? 'dark' : 'light'
    }

    // Toggle theme
    const toggleTheme = value => {
      isDark.value = value
      localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
      applyTheme()
    }

    // Handle sign out - Simple approach
    const handleSignOut = () => {
      console.log('Sign out clicked - immediate redirect')

      if (signOutLoading.value) {
        return
      }

      signOutLoading.value = true

      // Try to sign out in background, but don't wait
      signOut(auth).catch(error => {
        console.error('Background signOut error:', error)
      })

      // Immediately redirect
      console.log('Redirecting immediately...')
      window.location.href = '/'
    }

    onMounted(() => {
      initializeTheme()
    })

    return {
      user,
      isDark,
      signOutLoading,
      toggleTheme,
      handleSignOut,
    }
  },
}
</script>
