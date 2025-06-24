<template>
  <v-snackbar
    v-model="showUpdatePrompt"
    :timeout="-1"
    location="bottom"
    color="primary"
    class="pwa-update-prompt"
  >
    <div class="d-flex align-center">
      <v-icon class="mr-2">mdi-refresh</v-icon>
      <span>A new version is available!</span>
    </div>

    <template v-slot:actions>
      <v-btn
        color="white"
        variant="text"
        size="small"
        @click="updateApp"
        :loading="updating"
      >
        Update
      </v-btn>
      <v-btn color="white" variant="text" size="small" @click="dismissUpdate">
        Later
      </v-btn>
    </template>
  </v-snackbar>
</template>

<script>
import { ref, onMounted, nextTick } from 'vue'

export default {
  name: 'PWAUpdatePrompt',
  setup() {
    const showUpdatePrompt = ref(false)
    const updating = ref(false)
    let updateSW = null

    const registerSW = async () => {
      // Only run in browser environment
      if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        return
      }

      try {
        // Wait for next tick to ensure Vue is fully initialized
        await nextTick()

        // Dynamic import with better error handling
        const pwaModule = await import('virtual:pwa-register').catch(() => null)

        if (!pwaModule) {
          console.log('PWA module not available (likely in development mode)')
          return
        }

        const { registerSW: registerServiceWorker } = pwaModule

        updateSW = registerServiceWorker({
          onNeedRefresh() {
            console.log('New content available, prompting user to update')
            showUpdatePrompt.value = true
          },
          onOfflineReady() {
            console.log('App ready to work offline')
          },
          onRegisterError(error) {
            console.error('Service worker registration failed:', error)
          },
        })
      } catch (error) {
        console.log('PWA registration failed:', error.message)
      }
    }

    const updateApp = async () => {
      if (updateSW) {
        updating.value = true
        try {
          await updateSW(true)
          // Force page reload to activate new service worker
          window.location.reload()
        } catch (error) {
          console.error('Failed to update app:', error)
          updating.value = false
        }
      }
    }

    const dismissUpdate = () => {
      showUpdatePrompt.value = false
    }

    onMounted(() => {
      // Add small delay to ensure everything is properly initialized
      setTimeout(registerSW, 100)
    })

    return {
      showUpdatePrompt,
      updating,
      updateApp,
      dismissUpdate,
    }
  },
}
</script>

<style scoped>
.pwa-update-prompt {
  z-index: 9999;
}

.pwa-update-prompt .v-snackbar__content {
  padding: 16px;
}
</style>
