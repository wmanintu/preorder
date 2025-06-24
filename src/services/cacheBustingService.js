/**
 * Unified Cache Busting Service
 *
 * A comprehensive, efficient cache management system that handles:
 * - Version detection and comparison
 * - Automatic cache invalidation on updates
 * - Service worker lifecycle management
 * - User notifications and experience
 */

class CacheBustingService {
  constructor() {
    this.version = import.meta.env.VITE_APP_VERSION || '1.0.0'
    this.buildTime = import.meta.env.VITE_BUILD_TIME || Date.now().toString()
    this.isProcessingUpdate = false
    this.checkInterval = null
    this.updateCallbacks = []
    this.isDevelopment = import.meta.env.DEV

    // Storage keys
    this.STORAGE_KEYS = {
      VERSION: 'app-version',
      BUILD_TIME: 'app-build-time',
      LAST_CACHE_CLEAR: 'last-cache-clear',
      UPDATE_AVAILABLE: 'update-available',
    }

    // Preserve these keys during cache clear
    this.PRESERVE_KEYS = [
      'firebase-auth-user',
      'vuex',
      'user-preferences',
      ...Object.values(this.STORAGE_KEYS),
    ]
  }

  /**
   * Initialize the cache busting service
   */
  init() {
    // Skip cache busting in development mode
    if (this.isDevelopment) {
      console.log(`🔄 Cache Busting Service: Skipping in development mode`)
      return
    }

    console.log(`🔄 Cache Busting Service initialized`)
    console.log(`   Version: ${this.version}`)
    console.log(`   Build: ${this.buildTime}`)

    // Check for updates immediately
    this.checkForUpdates()

    // Set up periodic checks (every 30 seconds)
    this.startPeriodicChecks()

    // Listen for page visibility changes
    this.setupVisibilityListeners()

    // Make available globally for debugging
    this.setupGlobalAccess()
  }

  /**
   * Check for version updates
   */
  async checkForUpdates() {
    if (this.isProcessingUpdate) {
      return false
    }

    try {
      const storedVersion = localStorage.getItem(this.STORAGE_KEYS.VERSION)
      const storedBuildTime = localStorage.getItem(this.STORAGE_KEYS.BUILD_TIME)

      const hasVersionChanged = storedVersion && storedVersion !== this.version
      const hasBuildChanged =
        storedBuildTime && storedBuildTime !== this.buildTime

      if (hasVersionChanged || hasBuildChanged) {
        console.log(`🚨 Update detected!`)
        console.log(`   Version: ${storedVersion} → ${this.version}`)
        console.log(`   Build: ${storedBuildTime} → ${this.buildTime}`)

        await this.handleUpdate()
        return true
      }

      // Store current version if not present
      this.storeCurrentVersion()
      return false
    } catch (error) {
      console.error('❌ Error checking for updates:', error)
      return false
    }
  }

  /**
   * Handle version update
   */
  async handleUpdate() {
    if (this.isProcessingUpdate) return

    this.isProcessingUpdate = true

    try {
      console.log('🧹 Processing update...')

      // Clear all caches
      await this.clearAllCaches()

      // Unregister old service workers
      await this.unregisterServiceWorkers()

      // Update stored version info
      this.storeCurrentVersion()
      localStorage.setItem(
        this.STORAGE_KEYS.LAST_CACHE_CLEAR,
        Date.now().toString()
      )

      // Notify callbacks
      this.notifyUpdateCallbacks()

      // Show notification and reload
      this.showUpdateNotification()
    } catch (error) {
      console.error('❌ Error handling update:', error)
      // Force reload as fallback
      this.forceReload()
    } finally {
      this.isProcessingUpdate = false
    }
  }

  /**
   * Clear all caches with smart preservation
   */
  async clearAllCaches() {
    console.log('🗑️ Clearing all caches...')

    try {
      // Clear service worker caches
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        console.log(`   Found ${cacheNames.length} caches to clear`)

        const deletePromises = cacheNames.map(async cacheName => {
          try {
            const deleted = await caches.delete(cacheName)
            console.log(`   ${deleted ? '✅' : '❌'} ${cacheName}`)
            return deleted
          } catch (err) {
            console.warn(`   ⚠️ Failed to delete ${cacheName}:`, err)
            return false
          }
        })

        await Promise.all(deletePromises)
      }

      // Clear browser storage with preservation
      this.clearBrowserStorage()

      console.log('✅ All caches cleared successfully')
    } catch (error) {
      console.error('❌ Error clearing caches:', error)
      throw error
    }
  }

  /**
   * Clear browser storage while preserving important data
   */
  clearBrowserStorage() {
    try {
      // Backup important data
      const backupData = {}
      this.PRESERVE_KEYS.forEach(key => {
        const value = localStorage.getItem(key)
        if (value) {
          backupData[key] = value
        }
      })

      // Clear storage
      localStorage.clear()
      sessionStorage.clear()

      // Restore important data
      Object.entries(backupData).forEach(([key, value]) => {
        localStorage.setItem(key, value)
      })

      console.log(
        `✅ Browser storage cleared (preserved ${Object.keys(backupData).length} items)`
      )
    } catch (error) {
      console.error('❌ Error clearing browser storage:', error)
    }
  }

  /**
   * Unregister all service workers
   */
  async unregisterServiceWorkers() {
    if (!('serviceWorker' in navigator)) return

    try {
      const registrations = await navigator.serviceWorker.getRegistrations()
      console.log(`🔧 Unregistering ${registrations.length} service workers`)

      const unregisterPromises = registrations.map(async registration => {
        await registration.unregister()
        console.log('✅ Service worker unregistered')
      })

      await Promise.all(unregisterPromises)
    } catch (error) {
      console.error('❌ Error unregistering service workers:', error)
    }
  }

  /**
   * Store current version information
   */
  storeCurrentVersion() {
    localStorage.setItem(this.STORAGE_KEYS.VERSION, this.version)
    localStorage.setItem(this.STORAGE_KEYS.BUILD_TIME, this.buildTime)
  }

  /**
   * Set up periodic update checks
   */
  startPeriodicChecks() {
    this.checkInterval = setInterval(() => {
      this.checkForUpdates()
    }, 30000) // Check every 30 seconds
  }

  /**
   * Stop periodic checks
   */
  stopPeriodicChecks() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }
  }

  /**
   * Set up visibility change listeners
   */
  setupVisibilityListeners() {
    // Check when page becomes visible
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.checkForUpdates()
      }
    })

    // Check when window gains focus
    window.addEventListener('focus', () => {
      this.checkForUpdates()
    })
  }

  /**
   * Register callback for update notifications
   */
  onUpdate(callback) {
    this.updateCallbacks.push(callback)
  }

  /**
   * Notify all registered callbacks
   */
  notifyUpdateCallbacks() {
    this.updateCallbacks.forEach(callback => {
      try {
        callback({
          version: this.version,
          buildTime: this.buildTime,
          timestamp: Date.now(),
        })
      } catch (error) {
        console.error('Error in update callback:', error)
      }
    })
  }

  /**
   * Show update notification
   */
  showUpdateNotification() {
    // Dispatch custom event for UI components
    window.dispatchEvent(
      new CustomEvent('cacheUpdateRequired', {
        detail: {
          version: this.version,
          buildTime: this.buildTime,
          timestamp: Date.now(),
        },
      })
    )

    // Auto-reload after brief delay
    setTimeout(() => {
      this.forceReload()
    }, 2000)
  }

  /**
   * Force reload the application
   */
  forceReload() {
    console.log('🔄 Reloading application...')
    window.location.href = window.location.href + '?cache-cleared=' + Date.now()
  }

  /**
   * Emergency cache clear (for testing/debugging)
   */
  async emergencyClear() {
    console.log('🚨 Emergency cache clear initiated')

    try {
      await this.clearAllCaches()
      await this.unregisterServiceWorkers()

      alert('Emergency cache clear completed. Reloading...')
      this.forceReload()
    } catch (error) {
      console.error('❌ Emergency clear failed:', error)
      alert('Emergency clear failed. Force reloading...')
      window.location.reload()
    }
  }

  /**
   * Get current cache information
   */
  async getCacheInfo() {
    if (!('caches' in window)) {
      return { supported: false, caches: [] }
    }

    try {
      const cacheNames = await caches.keys()
      const cacheInfo = []

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName)
        const keys = await cache.keys()
        cacheInfo.push({
          name: cacheName,
          size: keys.length,
          urls: keys.slice(0, 3).map(req => req.url), // First 3 URLs as examples
        })
      }

      return {
        supported: true,
        caches: cacheInfo,
        version: this.version,
        buildTime: this.buildTime,
      }
    } catch (error) {
      console.error('Error getting cache info:', error)
      return { supported: true, caches: [], error: error.message }
    }
  }

  /**
   * Set up global access for debugging
   */
  setupGlobalAccess() {
    window.cacheBusting = {
      checkForUpdates: () => this.checkForUpdates(),
      emergencyClear: () => this.emergencyClear(),
      getCacheInfo: () => this.getCacheInfo(),
      getVersion: () => ({ version: this.version, buildTime: this.buildTime }),
      forceReload: () => this.forceReload(),
    }

    console.log('🛠️ Cache busting commands available:')
    console.log('  - window.cacheBusting.checkForUpdates()')
    console.log('  - window.cacheBusting.emergencyClear()')
    console.log('  - window.cacheBusting.getCacheInfo()')
    console.log('  - window.cacheBusting.getVersion()')
  }

  /**
   * Clean up resources
   */
  destroy() {
    this.stopPeriodicChecks()
    this.updateCallbacks = []

    // Remove global access
    if (window.cacheBusting) {
      delete window.cacheBusting
    }
  }
}

// Create singleton instance
export const cacheBustingService = new CacheBustingService()

// Auto-initialize when imported
if (typeof window !== 'undefined') {
  // Initialize after a short delay to ensure DOM is ready
  setTimeout(() => {
    cacheBustingService.init()
  }, 100)
}

export default cacheBustingService
