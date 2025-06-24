<template>
  <v-footer class="text-center d-flex flex-column">
    <div class="pa-4">
      <div class="text-body-2 text-medium-emphasis mb-2">
        <strong>PreOrder</strong> - Real-time collaborative ordering platform
      </div>

      <v-divider class="my-3"></v-divider>

      <div class="d-flex flex-column flex-sm-row justify-center align-center">
        <div class="text-body-2 text-medium-emphasis">
          © {{ currentYear }} PreOrder. All rights reserved.
        </div>

        <v-divider vertical class="mx-3 d-none d-sm-block"></v-divider>

        <div class="text-body-2 text-medium-emphasis mt-2 mt-sm-0">
          Developed by <strong class="text-primary">Wut Manintu</strong>
        </div>

        <v-divider vertical class="mx-3 d-none d-sm-block" style=""></v-divider>

        <div
          class="text-body-2 text-medium-emphasis mt-2 mt-sm-0 d-flex align-center"
        >
          <v-icon size="small" class="mr-1">mdi-tag</v-icon>
          <span>v{{ appVersion }}</span>
          <v-chip
            v-if="showUpdateIndicator"
            size="x-small"
            color="warning"
            class="ml-2"
            @click="showVersionInfo"
          >
            Update Available
          </v-chip>
          <VersionInfo class="ml-2" />
        </div>
      </div>
    </div>
  </v-footer>
</template>

<script>
import { cacheManager } from '../util/cacheManager'
import VersionInfo from './VersionInfo.vue'

export default {
  name: 'AppFooter',

  components: {
    VersionInfo,
  },

  data() {
    return {
      showUpdateIndicator: false,
      lastKnownVersion: null,
    }
  },

  computed: {
    currentYear() {
      return new Date().getFullYear()
    },

    appVersion() {
      return import.meta.env.VITE_APP_VERSION || '1.0.0'
    },
  },

  mounted() {
    // Listen for cache update events
    this.setupVersionMonitoring()
  },

  beforeUnmount() {
    // Clean up event listeners
    window.removeEventListener('cacheUpdated', this.handleCacheUpdate)
    window.removeEventListener('swUpdateAvailable', this.handleSwUpdate)
  },

  methods: {
    setupVersionMonitoring() {
      // Check if there's a version mismatch (indicating update available)
      const storedVersion = localStorage.getItem('app-version')
      if (storedVersion && storedVersion !== this.appVersion) {
        this.showUpdateIndicator = true
        this.lastKnownVersion = storedVersion
      }

      // Listen for cache update events
      window.addEventListener('cacheUpdated', this.handleCacheUpdate)
      window.addEventListener('swUpdateAvailable', this.handleSwUpdate)
    },

    handleCacheUpdate(event) {
      console.log('Cache update detected in footer:', event.detail)
      this.showUpdateIndicator = true
    },

    handleSwUpdate(event) {
      console.log('Service Worker update detected in footer:', event.detail)
      this.showUpdateIndicator = true
    },

    showVersionInfo() {
      const message = this.lastKnownVersion
        ? `Update available! Current: v${this.appVersion}, Previous: v${this.lastKnownVersion}`
        : `Update available! Current version: v${this.appVersion}`

      // Use Vuetify snackbar or toast notification if available
      if (this.$toast) {
        this.$toast.info(message, {
          timeout: 5000,
          action: {
            text: 'Update Now',
            onClick: () => {
              window.location.reload()
            },
          },
        })
      } else {
        // Fallback to alert
        if (
          confirm(
            `${message}\n\nWould you like to refresh the page to get the latest version?`
          )
        ) {
          window.location.reload()
        }
      }
    },
  },
}
</script>
