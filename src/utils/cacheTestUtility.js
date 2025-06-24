/**
 * Development Cache Testing Utility
 *
 * Provides easy-to-use commands for testing cache busting
 * during development and debugging.
 */

export class CacheTestUtility {
  constructor() {
    this.isDevMode = import.meta.env.DEV
  }

  /**
   * Initialize development utilities
   */
  init() {
    if (!this.isDevMode && !localStorage.getItem('enable-cache-dev-tools')) {
      return // Only enable in dev mode or when explicitly enabled
    }

    this.setupGlobalCommands()
    this.logAvailableCommands()
  }

  /**
   * Set up global commands for testing
   */
  setupGlobalCommands() {
    window.cacheTest = {
      // Simulate version update
      simulateUpdate: async () => {
        console.log('🧪 Simulating version update...')
        localStorage.removeItem('app-version')
        localStorage.removeItem('app-build-time')

        if (window.cacheBusting) {
          await window.cacheBusting.checkForUpdates()
        }

        console.log('✅ Update simulation complete')
      },

      // Show current cache state
      showCacheState: async () => {
        if (window.cacheBusting) {
          const info = await window.cacheBusting.getCacheInfo()
          console.log('📊 Current Cache State:', info)
          return info
        }
      },

      // Quick cache clear
      quickClear: async () => {
        if (window.cacheBusting) {
          await window.cacheBusting.emergencyClear()
        }
      },

      // Enable dev tools in production
      enableDevTools: () => {
        localStorage.setItem('enable-cache-dev-tools', 'true')
        console.log('✅ Cache dev tools enabled. Refresh to activate.')
      },

      // Show version info
      showVersion: () => {
        if (window.cacheBusting) {
          const version = window.cacheBusting.getVersion()
          console.log('📋 Version Info:', version)
          return version
        }
      },
    }
  }

  /**
   * Log available testing commands
   */
  logAvailableCommands() {
    console.log(`
🧪 CACHE TESTING COMMANDS AVAILABLE:

  cacheTest.simulateUpdate()   - Simulate a version update
  cacheTest.showCacheState()   - Show current cache information
  cacheTest.quickClear()       - Emergency cache clear
  cacheTest.showVersion()      - Show current version info
  cacheTest.enableDevTools()   - Enable tools in production

📝 To enable in production: cacheTest.enableDevTools()
`)
  }
}

// Auto-initialize
const cacheTestUtility = new CacheTestUtility()

if (typeof window !== 'undefined') {
  // Initialize after DOM is ready
  document.addEventListener('DOMContentLoaded', () => {
    cacheTestUtility.init()
  })

  // Fallback initialization
  setTimeout(() => {
    cacheTestUtility.init()
  }, 1000)
}

export default cacheTestUtility
