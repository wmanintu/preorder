<template>
  <v-snackbar
    v-model="showUpdateAvailable"
    :timeout="-1"
    color="primary"
    location="bottom"
    multi-line
  >
    <div class="d-flex align-center">
      <v-icon class="mr-2">mdi-download</v-icon>
      <span>A new version is available!</span>
    </div>
    <template v-slot:actions>
      <v-btn
        color="white"
        variant="text"
        @click="refreshApp"
        :loading="isUpdating"
      >
        Update
      </v-btn>
      <v-btn color="white" variant="text" @click="dismissUpdate"> Later </v-btn>
    </template>
  </v-snackbar>

  <!-- Dev Controls - Commented out for production
  <div class="service-worker-controls" v-if="showDevControls">
    <v-btn
      @click="clearAllCaches"
      color="warning"
      variant="outlined"
      size="small"
      :loading="isClearingCache"
    >
      <v-icon left>mdi-cached</v-icon>
      Clear Cache
    </v-btn>
    <v-btn
      @click="forceUpdate"
      color="info"
      variant="outlined"
      size="small"
      class="ml-2"
      :loading="isUpdating"
    >
      <v-icon left>mdi-refresh</v-icon>
      Force Update
    </v-btn>
  </div>
  -->
</template>

<script>
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { ref, computed } from 'vue'

export default {
  name: 'ServiceWorkerUpdate',
  setup() {
    const isUpdating = ref(false)
    const isClearingCache = ref(false)

    // Show dev controls in development or when localStorage flag is set
    const showDevControls = computed(() => {
      return (
        import.meta.env.DEV || localStorage.getItem('showSWControls') === 'true'
      )
    })

    const { needRefresh, updateServiceWorker } = useRegisterSW({
      onRegistered(r) {
        console.log('SW Registered: ' + r)
      },
      onRegisterError(error) {
        console.log('SW registration error', error)
      },
      onNeedRefresh() {
        console.log('SW needs refresh - update available')
        // Dispatch custom event to notify other components
        window.dispatchEvent(
          new CustomEvent('swUpdateAvailable', {
            detail: {
              type: 'SERVICE_WORKER_UPDATE',
              timestamp: Date.now(),
              version: import.meta.env.VITE_APP_VERSION,
            },
          })
        )
      },
    })

    const showUpdateAvailable = computed({
      get: () => needRefresh.value,
      set: value => {
        if (!value) {
          needRefresh.value = false
        }
      },
    })

    const refreshApp = async () => {
      isUpdating.value = true
      try {
        await updateServiceWorker(true)
      } catch (error) {
        console.error('Error updating service worker:', error)
      } finally {
        isUpdating.value = false
      }
    }

    const dismissUpdate = () => {
      showUpdateAvailable.value = false
    }

    const forceUpdate = async () => {
      isUpdating.value = true
      try {
        // Unregister all service workers
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          for (let registration of registrations) {
            await registration.unregister()
          }
        }

        // Clear all caches
        await clearAllCaches()

        // Force reload
        window.location.reload()
      } catch (error) {
        console.error('Error forcing update:', error)
        isUpdating.value = false
      }
    }

    const clearAllCaches = async () => {
      isClearingCache.value = true
      try {
        if ('caches' in window) {
          const cacheNames = await caches.keys()
          const deletePromises = cacheNames.map(cacheName =>
            caches.delete(cacheName)
          )
          await Promise.all(deletePromises)

          // Also clear localStorage and sessionStorage
          localStorage.clear()
          sessionStorage.clear()

          console.log('All caches cleared successfully')

          // Show success message (you might want to use your toast system here)
          alert('Cache cleared successfully! The page will reload.')
          window.location.reload()
        }
      } catch (error) {
        console.error('Error clearing caches:', error)
        alert('Error clearing cache. Please try again.')
      } finally {
        isClearingCache.value = false
      }
    }

    // Add global cache control functions
    window.clearAppCache = clearAllCaches
    window.forceAppUpdate = forceUpdate

    // Add console helper
    console.log('Cache control commands available:')
    console.log('- window.clearAppCache() - Clear all caches')
    console.log('- window.forceAppUpdate() - Force app update')
    console.log(
      '- localStorage.setItem("showSWControls", "true") - Show dev controls'
    )

    return {
      showUpdateAvailable,
      showDevControls,
      isUpdating,
      isClearingCache,
      refreshApp,
      dismissUpdate,
      forceUpdate,
      clearAllCaches,
    }
  },
}
</script>

<style scoped>
.service-worker-controls {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  display: flex;
  gap: 8px;
}

@media (max-width: 600px) {
  .service-worker-controls {
    bottom: 80px;
    right: 10px;
  }
}
</style>
