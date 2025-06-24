/**
 * Cache Management Utility
 * Provides functions for managing service worker cache and app updates
 */

export class CacheManager {
  constructor() {
    this.version = import.meta.env.VITE_APP_VERSION || '1.0.0'
    this.cacheNames = [
      'preorder-app-cache',
      'preorder-api-cache',
      'preorder-static-cache',
      'google-fonts-cache',
      'gstatic-fonts-cache',
      'images-cache',
      'static-resources',
    ]
  }

  /**
   * Clear all application caches
   */
  async clearAllCaches() {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        console.log('Available caches:', cacheNames)

        const deletePromises = cacheNames.map(async cacheName => {
          console.log(`Deleting cache: ${cacheName}`)
          return caches.delete(cacheName)
        })

        await Promise.all(deletePromises)
        console.log('All caches cleared successfully')
        return true
      }
      return false
    } catch (error) {
      console.error('Error clearing caches:', error)
      throw error
    }
  }

  /**
   * Clear specific cache by name
   */
  async clearCache(cacheName) {
    try {
      if ('caches' in window) {
        const deleted = await caches.delete(cacheName)
        console.log(`Cache ${cacheName} ${deleted ? 'deleted' : 'not found'}`)
        return deleted
      }
      return false
    } catch (error) {
      console.error(`Error clearing cache ${cacheName}:`, error)
      throw error
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheInfo() {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        const cacheInfo = []

        for (const cacheName of cacheNames) {
          const cache = await caches.open(cacheName)
          const keys = await cache.keys()
          cacheInfo.push({
            name: cacheName,
            size: keys.length,
            urls: keys.map(key => key.url),
          })
        }

        return cacheInfo
      }
      return []
    } catch (error) {
      console.error('Error getting cache info:', error)
      return []
    }
  }

  /**
   * Force application update by clearing caches and reloading
   */
  async forceUpdate() {
    try {
      // Clear all caches
      await this.clearAllCaches()

      // Clear browser storage
      this.clearBrowserStorage()

      // Unregister service workers
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        for (let registration of registrations) {
          console.log('Unregistering service worker:', registration)
          await registration.unregister()
        }
      }

      // Force reload
      window.location.reload(true)
    } catch (error) {
      console.error('Error forcing update:', error)
      throw error
    }
  }

  /**
   * Clear browser storage (localStorage, sessionStorage)
   */
  clearBrowserStorage(excludeKeys = []) {
    try {
      // Save excluded keys
      const savedData = {}
      excludeKeys.forEach(key => {
        if (localStorage.getItem(key)) {
          savedData[key] = localStorage.getItem(key)
        }
      })

      // Clear storage
      localStorage.clear()
      sessionStorage.clear()

      // Restore excluded keys
      Object.keys(savedData).forEach(key => {
        localStorage.setItem(key, savedData[key])
      })

      console.log('Browser storage cleared')
    } catch (error) {
      console.error('Error clearing browser storage:', error)
    }
  }

  /**
   * Check if app version has changed and clear cache if needed
   */
  async checkVersionUpdate() {
    const storedVersion = localStorage.getItem('app-version')
    const storedBuildTime = localStorage.getItem('app-build-time')
    const currentVersion = this.version
    const currentBuildTime = import.meta.env.VITE_BUILD_TIME

    console.log('Version check:', {
      storedVersion,
      currentVersion,
      storedBuildTime,
      currentBuildTime,
    })

    // Check if either version or build time has changed
    const versionChanged = storedVersion && storedVersion !== currentVersion
    const buildTimeChanged =
      storedBuildTime && storedBuildTime !== currentBuildTime

    if (versionChanged || buildTimeChanged) {
      console.log(
        `App update detected: ${storedVersion} -> ${currentVersion} (build: ${storedBuildTime} -> ${currentBuildTime})`
      )

      // Aggressively clear ALL caches on version change
      await this.clearAllCaches()

      // Clear service worker caches specifically
      await this.clearServiceWorkerCaches()

      // Update stored version and build time
      localStorage.setItem('app-version', currentVersion)
      localStorage.setItem(
        'app-build-time',
        currentBuildTime || Date.now().toString()
      )

      // Set flag for UI notification
      localStorage.setItem('version-updated', 'true')

      console.log('Cache cleared due to version/build change')
      return true
    } else if (!storedVersion) {
      localStorage.setItem('app-version', currentVersion)
      localStorage.setItem(
        'app-build-time',
        currentBuildTime || Date.now().toString()
      )
    }

    return false
  }

  /**
   * Clear service worker specific caches
   */
  async clearServiceWorkerCaches() {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys()

        // Target service worker related caches
        const swCachePatterns = [
          /workbox/i,
          /sw-/i,
          /precache/i,
          /runtime/i,
          /preorder/i,
        ]

        const swCaches = cacheNames.filter(cacheName =>
          swCachePatterns.some(pattern => pattern.test(cacheName))
        )

        console.log(
          `Clearing ${swCaches.length} service worker caches:`,
          swCaches
        )

        const deletePromises = swCaches.map(async cacheName => {
          console.log(`Deleting SW cache: ${cacheName}`)
          return caches.delete(cacheName)
        })

        await Promise.all(deletePromises)
        console.log('Service worker caches cleared successfully')

        return true
      }
      return false
    } catch (error) {
      console.error('Error clearing service worker caches:', error)
      return false
    }
  }
  /**
   * Clear caches from old app versions
   */
  async clearOldVersionCaches(oldVersion) {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        console.log('Available caches before cleanup:', cacheNames)

        // Clear ALL caches that might contain old version assets
        const oldCachePatterns = [
          /workbox/,
          /static-assets/,
          /external-resources/,
          /preorder/,
          /sw-/,
          /precache/,
          /runtime/,
          new RegExp(oldVersion.replace(/\./g, '\\.')),
        ]

        // Actually, let's just clear ALL caches to be safe
        const cachesToDelete = cacheNames

        console.log(
          `Clearing ALL ${cachesToDelete.length} caches for version update:`,
          cachesToDelete
        )

        const deletePromises = cachesToDelete.map(async cacheName => {
          console.log(`Deleting cache: ${cacheName}`)
          try {
            return await caches.delete(cacheName)
          } catch (err) {
            console.warn(`Failed to delete cache ${cacheName}:`, err)
            return false
          }
        })

        await Promise.all(deletePromises)
        console.log('All caches cleared successfully for version update')

        return true
      }
      return false
    } catch (error) {
      console.error('Error clearing old version caches:', error)
      return false
    }
  }

  /**
   * Preload critical resources
   */
  async preloadCriticalResources() {
    const criticalResources = [
      '/src/main.js',
      '/src/App.vue',
      '/src/config/firebase.js',
    ]

    try {
      const cache = await caches.open('preorder-critical-cache')
      const requests = criticalResources.map(url => {
        const request = new Request(url, { mode: 'cors' })
        return cache.add(request).catch(err => {
          console.warn(`Failed to cache ${url}:`, err)
        })
      })

      await Promise.all(requests)
      console.log('Critical resources preloaded')
    } catch (error) {
      console.error('Error preloading critical resources:', error)
    }
  }

  /**
   * Set up cache update notifications
   */
  setupCacheUpdateNotifications() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', event => {
        if (event.data && event.data.type === 'CACHE_UPDATED') {
          console.log('Cache updated:', event.data)

          // You can dispatch a custom event here to notify components
          window.dispatchEvent(
            new CustomEvent('cacheUpdated', {
              detail: event.data,
            })
          )
        }
      })
    }
  }
}

// Create a singleton instance
export const cacheManager = new CacheManager()

// Make cache manager available globally for debugging
if (typeof window !== 'undefined') {
  window.cacheManager = cacheManager

  // Add console helpers
  console.log('Cache Manager loaded. Available commands:')
  console.log('- window.cacheManager.clearAllCaches() - Clear all caches')
  console.log('- window.cacheManager.forceUpdate() - Force app update')
  console.log('- window.cacheManager.getCacheInfo() - Get cache information')
  console.log(
    '- window.cacheManager.clearCache("cache-name") - Clear specific cache'
  )
}

export default cacheManager
