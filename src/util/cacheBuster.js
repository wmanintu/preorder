/**
 * Cache Buster Utility - For Testing and Emergency Cache Clearing
 *
 * This utility provides aggressive cache clearing functions that can be called
 * from the browser console for testing or emergency situations.
 */

class CacheBuster {
  constructor() {
    this.isClearing = false
  }

  /**
   * Nuclear option - clear everything and reload
   */
  async nukeCache() {
    if (this.isClearing) {
      console.log('Cache clearing already in progress...')
      return
    }

    this.isClearing = true
    console.log('🚨 NUCLEAR CACHE CLEAR - This will clear EVERYTHING!')

    try {
      // 1. Clear all caches
      if ('caches' in window) {
        const cacheNames = await caches.keys()
        console.log(`💣 Deleting ${cacheNames.length} caches:`, cacheNames)

        await Promise.all(
          cacheNames.map(async name => {
            const deleted = await caches.delete(name)
            console.log(`   ${deleted ? '✅' : '❌'} ${name}`)
          })
        )
      }

      // 2. Unregister all service workers
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        console.log(`🔧 Unregistering ${registrations.length} service workers`)

        for (let registration of registrations) {
          await registration.unregister()
          console.log('✅ Service worker unregistered')
        }
      }

      // 3. Clear all storage (except preserve list)
      const preserve = [
        'firebase-auth-user', // Keep user logged in
        'firebase-config', // Keep Firebase config
      ]

      const preservedData = {}
      preserve.forEach(key => {
        if (localStorage.getItem(key)) {
          preservedData[key] = localStorage.getItem(key)
        }
      })

      localStorage.clear()
      sessionStorage.clear()

      // Restore preserved data
      Object.keys(preservedData).forEach(key => {
        localStorage.setItem(key, preservedData[key])
      })

      console.log('✅ Storage cleared (with preservation)')

      // 4. Clear IndexedDB if exists
      if ('indexedDB' in window) {
        try {
          // This is a bit aggressive but necessary for some PWAs
          const databases = await indexedDB.databases()
          for (const db of databases) {
            if (db.name && db.name.includes('firebase') === false) {
              indexedDB.deleteDatabase(db.name)
              console.log(`🗑️ Deleted IndexedDB: ${db.name}`)
            }
          }
        } catch (err) {
          console.warn('Could not clear IndexedDB:', err)
        }
      }

      console.log('💥 CACHE NUKE COMPLETE - Reloading in 3 seconds...')

      // Show visible alert
      const alertDiv = document.createElement('div')
      alertDiv.innerHTML = `
        <div style="
          position: fixed; 
          top: 50%; 
          left: 50%; 
          transform: translate(-50%, -50%);
          background: #f44336; 
          color: white; 
          padding: 20px; 
          border-radius: 8px;
          z-index: 9999;
          font-family: Arial, sans-serif;
          text-align: center;
          box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        ">
          <h3>🚨 CACHE CLEARED</h3>
          <p>All caches have been cleared.<br/>Reloading application...</p>
          <div style="margin-top: 10px;">
            <div style="
              width: 100%; 
              height: 4px; 
              background: rgba(255,255,255,0.3); 
              border-radius: 2px;
              overflow: hidden;
            ">
              <div id="progress-bar" style="
                width: 0%; 
                height: 100%; 
                background: white; 
                transition: width 3s linear;
              "></div>
            </div>
          </div>
        </div>
      `
      document.body.appendChild(alertDiv)

      // Animate progress bar
      setTimeout(() => {
        document.getElementById('progress-bar').style.width = '100%'
      }, 100)

      // Reload after delay
      setTimeout(() => {
        window.location.href =
          window.location.href + '?cache-cleared=' + Date.now()
      }, 3000)
    } catch (error) {
      console.error('❌ Error during cache nuke:', error)
      alert('Error clearing caches. Force reloading...')
      window.location.reload()
    } finally {
      this.isClearing = false
    }
  }

  /**
   * Quick cache clear - just caches, no storage
   */
  async quickClear() {
    console.log('🧹 Quick cache clear...')

    if ('caches' in window) {
      const cacheNames = await caches.keys()
      console.log(`Clearing ${cacheNames.length} caches`)

      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Caches cleared')
    }
  }

  /**
   * Get cache information
   */
  async getCacheInfo() {
    if (!('caches' in window)) {
      console.log('❌ Cache API not supported')
      return
    }

    const cacheNames = await caches.keys()
    console.log(`📊 Found ${cacheNames.length} caches:`)

    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName)
      const keys = await cache.keys()
      console.log(`   📦 ${cacheName}: ${keys.length} items`)

      // Show first few URLs as examples
      const urls = keys.slice(0, 3).map(req => req.url)
      if (urls.length > 0) {
        console.log(
          `      Examples: ${urls.join(', ')}${keys.length > 3 ? '...' : ''}`
        )
      }
    }
  }

  /**
   * Test version update simulation
   */
  async simulateVersionUpdate() {
    console.log('🧪 Simulating version update...')

    // Clear version info to trigger update detection
    localStorage.removeItem('app-version')
    localStorage.removeItem('app-build-time')

    // Trigger version checker if available
    if (window.versionChecker) {
      await window.versionChecker.checkForUpdates()
      console.log('✅ Version checker triggered')
    } else {
      console.log('⚠️ Version checker not available')
    }
  }

  /**
   * Show all available commands
   */
  help() {
    console.log(`
🛠️ CACHE BUSTER COMMANDS:

cacheBuster.nukeCache()           - Nuclear option: clear everything and reload
cacheBuster.quickClear()          - Quick cache clear only
cacheBuster.getCacheInfo()        - Show current cache information  
cacheBuster.simulateVersionUpdate() - Test version update detection
cacheBuster.help()                - Show this help

⚠️ WARNING: nukeCache() will clear all caches and reload the page!
`)
  }
}

// Create global instance
window.cacheBuster = new CacheBuster()

// Show help on load
console.log(`
🚨 CACHE BUSTER LOADED
Type 'cacheBuster.help()' for available commands
Type 'cacheBuster.nukeCache()' for nuclear cache clearing
`)

export default window.cacheBuster
