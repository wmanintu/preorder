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
      <span>New version {{ newVersion }} is available!</span>
    </div>
    <template v-slot:actions>
      <v-btn
        color="white"
        variant="text"
        @click="acceptUpdate"
        :loading="isUpdating"
      >
        Update Now
      </v-btn>
      <v-btn color="white" variant="text" @click="dismissUpdate"> Later </v-btn>
    </template>
  </v-snackbar>
</template>

<script>
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { cacheBustingService } from '@/services/cacheBustingService'

export default {
  name: 'ServiceWorkerUpdate',
  setup() {
    const isUpdating = ref(false)
    const showUpdateAvailable = ref(false)
    const newVersion = ref('')

    // Service worker registration
    const { needRefresh, updateServiceWorker } = useRegisterSW({
      onRegistered(registration) {
        console.log('✅ Service Worker registered')

        // Check for updates every 60 seconds
        setInterval(() => {
          registration.update()
        }, 60000)
      },

      onRegisterError(error) {
        console.error('❌ Service Worker registration error:', error)
      },

      onNeedRefresh() {
        console.log('🔄 Service Worker update available')
        showUpdateAvailable.value = true
        newVersion.value = cacheBustingService.version
      },

      onOfflineReady() {
        console.log('📱 App ready to work offline')
      },
    })

    // Handle cache update events from the cache busting service
    const handleCacheUpdate = event => {
      console.log('🔄 Cache update required:', event.detail)
      showUpdateAvailable.value = true
      newVersion.value = event.detail.version
    }

    // Accept the update
    const acceptUpdate = async () => {
      isUpdating.value = true

      try {
        console.log('🔄 Accepting update...')

        // Update service worker first
        if (needRefresh.value) {
          await updateServiceWorker(true)
        }

        // Let cache busting service handle the rest
        await cacheBustingService.handleUpdate()

        // The service will handle reload, but just in case:
        setTimeout(() => {
          window.location.reload()
        }, 2000)
      } catch (error) {
        console.error('❌ Error accepting update:', error)
        // Force reload as fallback
        window.location.reload()
      } finally {
        isUpdating.value = false
      }
    }

    // Dismiss the update notification
    const dismissUpdate = () => {
      showUpdateAvailable.value = false
      needRefresh.value = false
    }

    // Set up event listeners
    onMounted(() => {
      // Listen for cache update events
      window.addEventListener('cacheUpdateRequired', handleCacheUpdate)

      // Register callback with cache busting service
      cacheBustingService.onUpdate(updateInfo => {
        showUpdateAvailable.value = true
        newVersion.value = updateInfo.version
      })
    })

    // Clean up
    onUnmounted(() => {
      window.removeEventListener('cacheUpdateRequired', handleCacheUpdate)
    })

    return {
      showUpdateAvailable,
      newVersion,
      isUpdating,
      acceptUpdate,
      dismissUpdate,
    }
  },
}
</script>

<style scoped>
/* Clean, minimal styling */
</style>
