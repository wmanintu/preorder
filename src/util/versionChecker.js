/**
 * Version Checker Utility
 * Aggressively handles version updates and cache invalidation
 */

export class VersionChecker {
  constructor() {
    this.currentVersion = import.meta.env.VITE_APP_VERSION || '1.0.0'
    this.currentBuildTime =
      import.meta.env.VITE_BUILD_TIME || Date.now().toString()
    this.checkInterval = null
    this.isCheckingUpdate = false
  }

  /**
   * Initialize version checking
   */
  init() {
    console.log(
      `Version Checker initialized - Version: ${this.currentVersion}, Build: ${this.currentBuildTime}`
    )

    // Check immediately
    this.checkForUpdates()

    // Set up periodic checks
    this.startPeriodicChecks()

    // Listen for visibility changes to check when user comes back
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.checkForUpdates()
      }
    })

    // Listen for focus events
    window.addEventListener('focus', () => {
      this.checkForUpdates()
    })
  }

  /**
   * Start periodic update checks
   */
  startPeriodicChecks() {
    // Check every 30 seconds
    this.checkInterval = setInterval(() => {
      this.checkForUpdates()
    }, 30000)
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
   * Check for version updates
   */
  async checkForUpdates() {
    if (this.isCheckingUpdate) {
      return false
    }

    this.isCheckingUpdate = true

    try {
      const storedVersion = localStorage.getItem('app-version')
      const storedBuildTime = localStorage.getItem('app-build-time')

      console.log('Checking for updates:', {
        stored: { version: storedVersion, buildTime: storedBuildTime },
        current: {
          version: this.currentVersion,
          buildTime: this.currentBuildTime,
        },
      })

      const versionChanged =
        storedVersion && storedVersion !== this.currentVersion
      const buildTimeChanged =
        storedBuildTime && storedBuildTime !== this.currentBuildTime

      if (versionChanged || buildTimeChanged) {
        console.warn(`🔄 Version update detected!`)
        console.warn(`   Version: ${storedVersion} → ${this.currentVersion}`)
        console.warn(`   Build: ${storedBuildTime} → ${this.currentBuildTime}`)

        await this.handleVersionUpdate()
        return true
      }

      // Store version info if not present
      if (!storedVersion) {
        localStorage.setItem('app-version', this.currentVersion)
      }
      if (!storedBuildTime) {
        localStorage.setItem('app-build-time', this.currentBuildTime)
      }

      return false
    } catch (error) {
      console.error('Error checking for updates:', error)
      return false
    } finally {
      this.isCheckingUpdate = false
    }
  }

  /**
   * Handle version update
   */
  async handleVersionUpdate() {
    try {
      console.log('🧹 Handling version update - clearing all caches...')

      // Clear all caches aggressively
      await this.clearAllCaches()

      // Unregister service workers
      await this.unregisterServiceWorkers()

      // Update stored version info
      localStorage.setItem('app-version', this.currentVersion)
      localStorage.setItem('app-build-time', this.currentBuildTime)
      localStorage.setItem('version-updated', 'true')
      localStorage.setItem('last-cache-clear', Date.now().toString())

      // Notify user and reload
      this.notifyUserAndReload()
    } catch (error) {
      console.error('Error handling version update:', error)
      // Force reload anyway
      setTimeout(() => {
        window.location.reload()
      }, 2000)
    }
  }

  /**
   * Clear all caches aggressively
   */
  async clearAllCaches() {
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys()
        console.log(`🗑️ Clearing ${cacheNames.length} caches:`, cacheNames)

        // Delete all caches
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
        console.log('✅ All caches cleared')

        // Clear browser storage (but preserve auth)
        this.clearBrowserStorage()
      } catch (error) {
        console.error('Error clearing caches:', error)
      }
    }
  }

  /**
   * Clear browser storage with preservation of important data
   */
  clearBrowserStorage() {
    try {
      // Preserve important data
      const preserveKeys = [
        'firebase-auth-user',
        'vuex',
        'app-version',
        'app-build-time',
        'version-updated',
        'last-cache-clear',
      ]

      const preservedData = {}
      preserveKeys.forEach(key => {
        const value = localStorage.getItem(key)
        if (value) {
          preservedData[key] = value
        }
      })

      // Clear storage
      localStorage.clear()
      sessionStorage.clear()

      // Restore preserved data
      Object.keys(preservedData).forEach(key => {
        localStorage.setItem(key, preservedData[key])
      })

      console.log('✅ Browser storage cleared (with preservation)')
    } catch (error) {
      console.error('Error clearing browser storage:', error)
    }
  }

  /**
   * Unregister all service workers
   */
  async unregisterServiceWorkers() {
    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations()
        console.log(`🔧 Unregistering ${registrations.length} service workers`)

        for (let registration of registrations) {
          await registration.unregister()
          console.log('✅ Service worker unregistered')
        }
      } catch (error) {
        console.error('Error unregistering service workers:', error)
      }
    }
  }

  /**
   * Notify user and reload the application
   */
  notifyUserAndReload() {
    // Show notification
    const message = `🎉 App updated to version ${this.currentVersion}! Reloading...`
    console.log(message)

    // Try to use toast notification if available
    if (window.$toast) {
      window.$toast.success(message, {
        timeout: 3000,
        position: 'top-center',
      })
    } else {
      // Fallback to alert for immediate visibility
      alert(message)
    }

    // Reload after a brief delay
    setTimeout(() => {
      window.location.reload()
    }, 2000)
  }

  /**
   * Force immediate update check and reload
   */
  async forceUpdate() {
    console.log('🔄 Forcing app update...')
    await this.handleVersionUpdate()
  }

  /**
   * Get version info
   */
  getVersionInfo() {
    return {
      current: {
        version: this.currentVersion,
        buildTime: this.currentBuildTime,
      },
      stored: {
        version: localStorage.getItem('app-version'),
        buildTime: localStorage.getItem('app-build-time'),
        lastCacheClear: localStorage.getItem('last-cache-clear'),
      },
    }
  }
}

// Create singleton instance
export const versionChecker = new VersionChecker()

// Make available globally for debugging
if (typeof window !== 'undefined') {
  window.versionChecker = versionChecker

  console.log('Version Checker available globally:')
  console.log('- window.versionChecker.forceUpdate() - Force update')
  console.log('- window.versionChecker.getVersionInfo() - Get version info')
  console.log('- window.versionChecker.checkForUpdates() - Manual check')
}

export default versionChecker
