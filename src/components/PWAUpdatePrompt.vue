<template>
  <!-- Blocking Dialog that prevents interaction -->
  <v-dialog
    v-model="showUpdatePrompt"
    persistent
    no-click-animation
    max-width="400"
    class="elevation-24"
    style="z-index: 10000"
  >
    <v-card class="mx-auto">
      <v-card-title class="d-flex align-center">
        <v-icon class="mr-2">mdi-update</v-icon>
        <span>Update Required</span>
      </v-card-title>

      <v-card-text class="pa-6">
        <p class="mb-4 text-body-1">
          A new version is available and must be installed to continue.
        </p>
        <p class="text-caption text-medium-emphasis mb-0">
          This will refresh the app with the latest changes.
        </p>
      </v-card-text>

      <v-card-actions class="pa-6 pt-0">
        <v-btn
          @click="updateApp"
          :loading="updating"
          :disabled="updating"
          variant="elevated"
          size="large"
          class="text-none font-weight-medium mr-2"
        >
          Update Now
        </v-btn>

        <!-- Emergency escape button for stuck states -->
        <v-btn
          @click="forceRefresh"
          :disabled="updating"
          variant="outlined"
          size="large"
          class="text-none"
        >
          Force Refresh
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Blocking Overlay -->
  <v-overlay
    v-model="showUpdatePrompt"
    persistent
    opacity="0.85"
    class="d-flex align-center justify-center"
    style="z-index: 9999"
  >
    <div v-if="updating" class="text-center">
      <v-progress-circular
        indeterminate
        color="white"
        size="56"
        width="4"
        class="mb-4"
      />
      <p class="text-white text-h6 font-weight-medium mb-0">Updating...</p>
      <p class="text-white text-body-2 opacity-75 mt-2">Please wait a moment</p>
    </div>
  </v-overlay>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import {
  registerPWA,
  updateApp as updatePWAApp,
  cleanup,
  clearStuckPWAState,
} from '../utils/pwa.js'

export default {
  name: 'PWAUpdatePrompt',
  setup() {
    const showUpdatePrompt = ref(false)
    const updating = ref(false)

    const updateApp = async () => {
      updating.value = true
      console.log('🚀 User initiated app update')

      try {
        await updatePWAApp()
      } catch (error) {
        console.error('Update failed:', error)
        // Force hard refresh as fallback
        window.location.replace(window.location.href + '?t=' + Date.now())
      }
    }

    const forceRefresh = async () => {
      updating.value = true
      console.log('🧹 User forced refresh - clearing PWA state')

      try {
        await clearStuckPWAState()
        // Force hard refresh with cache bypass
        window.location.replace(window.location.href + '?nocache=' + Date.now())
      } catch (error) {
        console.error('Force refresh failed:', error)
        window.location.reload(true)
      }
    }

    let cleanupFunction = null

    onMounted(() => {
      // Register PWA with callback to show update prompt
      registerPWA(() => {
        showUpdatePrompt.value = true

        // Disable browser back button during update
        window.history.pushState(null, null, window.location.pathname)
        const preventBack = () => {
          if (showUpdatePrompt.value) {
            window.history.pushState(null, null, window.location.pathname)
          }
        }
        window.addEventListener('popstate', preventBack)

        // Store cleanup function
        cleanupFunction = () => {
          window.removeEventListener('popstate', preventBack)
        }
      })
    })

    onUnmounted(() => {
      // Clean up PWA resources
      cleanup()
      if (cleanupFunction) {
        cleanupFunction()
      }
    })

    return {
      showUpdatePrompt,
      updating,
      updateApp,
      forceRefresh,
    }
  },
}
</script>
