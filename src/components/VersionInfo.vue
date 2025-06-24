<template>
  <v-dialog v-model="dialog" max-width="500px">
    <template v-slot:activator="{ props }">
      <v-btn
        v-bind="props"
        variant="text"
        size="small"
        class="text-body-2"
        @click="openVersionDialog"
      >
        <v-icon size="small" class="mr-1">mdi-information-outline</v-icon>
        App Info
      </v-btn>
    </template>

    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon class="mr-2">mdi-information</v-icon>
        Application Information
      </v-card-title>

      <v-card-text>
        <v-list density="compact">
          <v-list-item>
            <template v-slot:prepend>
              <v-icon>mdi-tag</v-icon>
            </template>
            <v-list-item-title>Version</v-list-item-title>
            <v-list-item-subtitle>{{ appVersion }}</v-list-item-subtitle>
          </v-list-item>

          <v-list-item>
            <template v-slot:prepend>
              <v-icon>mdi-calendar</v-icon>
            </template>
            <v-list-item-title>Build Date</v-list-item-title>
            <v-list-item-subtitle>{{ buildDate }}</v-list-item-subtitle>
          </v-list-item>

          <v-list-item>
            <template v-slot:prepend>
              <v-icon>mdi-cached</v-icon>
            </template>
            <v-list-item-title>Cache Status</v-list-item-title>
            <v-list-item-subtitle>{{ cacheStatus }}</v-list-item-subtitle>
          </v-list-item>

          <v-list-item v-if="serviceWorkerStatus">
            <template v-slot:prepend>
              <v-icon>mdi-cog</v-icon>
            </template>
            <v-list-item-title>Service Worker</v-list-item-title>
            <v-list-item-subtitle>{{
              serviceWorkerStatus
            }}</v-list-item-subtitle>
          </v-list-item>

          <v-list-item v-if="lastUpdateCheck">
            <template v-slot:prepend>
              <v-icon>mdi-update</v-icon>
            </template>
            <v-list-item-title>Last Update Check</v-list-item-title>
            <v-list-item-subtitle>{{ lastUpdateCheck }}</v-list-item-subtitle>
          </v-list-item>
        </v-list>

        <v-divider class="my-4"></v-divider>

        <div class="text-body-2 text-medium-emphasis">
          <p><strong>Cache Management:</strong></p>
          <ul class="ml-4">
            <li>Static assets are cached for performance</li>
            <li>Updates are detected automatically</li>
            <li>Clear cache if experiencing issues</li>
          </ul>
        </div>
      </v-card-text>

      <v-card-actions class="justify-space-between">
        <div>
          <v-btn
            color="warning"
            variant="outlined"
            size="small"
            @click="clearCache"
            :loading="clearingCache"
          >
            <v-icon left>mdi-cached</v-icon>
            Clear Cache
          </v-btn>

          <v-btn
            color="info"
            variant="outlined"
            size="small"
            class="ml-2"
            @click="checkForUpdates"
            :loading="checkingUpdates"
          >
            <v-icon left>mdi-refresh</v-icon>
            Check Updates
          </v-btn>
        </div>

        <v-btn color="primary" @click="dialog = false">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { cacheManager } from '../util/cacheManager'

export default {
  name: 'VersionInfo',

  data() {
    return {
      dialog: false,
      clearingCache: false,
      checkingUpdates: false,
      serviceWorkerStatus: '',
      lastUpdateCheck: '',
      cacheStatus: 'Loading...',
    }
  },

  computed: {
    appVersion() {
      return import.meta.env.VITE_APP_VERSION || '1.0.0'
    },

    buildDate() {
      // Use build timestamp or current date as fallback
      const buildTime = import.meta.env.VITE_BUILD_TIME
      if (buildTime) {
        return new Date(parseInt(buildTime)).toLocaleString()
      }
      return 'Unknown'
    },
  },

  methods: {
    async openVersionDialog() {
      this.dialog = true
      await this.loadSystemInfo()
    },

    async loadSystemInfo() {
      try {
        // Check service worker status
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          this.serviceWorkerStatus =
            registrations.length > 0
              ? `Active (${registrations.length} registered)`
              : 'Not active'
        } else {
          this.serviceWorkerStatus = 'Not supported'
        }

        // Check cache info
        const cacheInfo = await cacheManager.getCacheInfo()
        const totalCaches = cacheInfo.length
        const totalCachedItems = cacheInfo.reduce(
          (sum, cache) => sum + cache.size,
          0
        )
        this.cacheStatus = `${totalCaches} caches, ${totalCachedItems} items`

        // Update check timestamp
        this.lastUpdateCheck = new Date().toLocaleString()
      } catch (error) {
        console.error('Error loading system info:', error)
        this.cacheStatus = 'Error loading cache info'
        this.serviceWorkerStatus = 'Error checking status'
      }
    },

    async clearCache() {
      this.clearingCache = true
      try {
        await cacheManager.clearAllCaches()
        this.cacheStatus = 'Cache cleared successfully'

        // Show success message
        if (this.$toast) {
          this.$toast.success('Cache cleared successfully! Page will reload.', {
            timeout: 2000,
          })
        }

        setTimeout(() => {
          window.location.reload()
        }, 2000)
      } catch (error) {
        console.error('Error clearing cache:', error)
        this.cacheStatus = 'Error clearing cache'

        if (this.$toast) {
          this.$toast.error('Failed to clear cache')
        }
      } finally {
        this.clearingCache = false
      }
    },

    async checkForUpdates() {
      this.checkingUpdates = true
      try {
        // Force a service worker update check
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          for (let registration of registrations) {
            await registration.update()
          }
        }

        this.lastUpdateCheck = new Date().toLocaleString()

        if (this.$toast) {
          this.$toast.info('Update check completed')
        }
      } catch (error) {
        console.error('Error checking for updates:', error)
        if (this.$toast) {
          this.$toast.error('Failed to check for updates')
        }
      } finally {
        this.checkingUpdates = false
      }
    },
  },
}
</script>

<style scoped>
.v-list-item-subtitle {
  font-family: 'Courier New', monospace;
}
</style>
