/**
 * Preorder App - Cache Clearing Utilities
 *
 * These utilities can be used to clear various types of browser cache
 * for the Preorder application. Useful for debugging or when users
 * experience caching issues.
 *
 * Usage:
 * 1. Open browser DevTools (F12)
 * 2. Go to Console tab
 * 3. Copy and paste any of these functions
 * 4. Call the appropriate function
 */

/**
 * Clear all application cache (localStorage, sessionStorage, indexedDB)
 * This is the most comprehensive cache clearing function
 */
window.clearAppCache = async function () {
  console.log('🧹 Starting comprehensive cache clearing...')

  try {
    // Clear localStorage
    localStorage.clear()
    console.log('✅ localStorage cleared')

    // Clear sessionStorage
    sessionStorage.clear()
    console.log('✅ sessionStorage cleared')

    // Clear IndexedDB (Firebase uses this)
    if ('indexedDB' in window) {
      const databases = await indexedDB.databases()
      await Promise.all(
        databases.map(db => {
          return new Promise((resolve, reject) => {
            const deleteReq = indexedDB.deleteDatabase(db.name)
            deleteReq.onsuccess = () => resolve()
            deleteReq.onerror = () => reject(deleteReq.error)
          })
        })
      )
      console.log('✅ IndexedDB cleared')
    }

    // Clear service worker cache
    if ('serviceWorker' in navigator && 'caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Service Worker cache cleared')
    }

    // Unregister service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map(reg => reg.unregister()))
      console.log('✅ Service Workers unregistered')
    }

    console.log('🎉 All cache cleared successfully!')
    console.log('💡 Refresh the page to see changes')
  } catch (error) {
    console.error('❌ Error clearing cache:', error)
  }
}

/**
 * Clear only Firebase-related cache
 */
window.clearFirebaseCache = async function () {
  console.log('🔥 Clearing Firebase cache...')

  try {
    // Clear Firebase-specific localStorage keys
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('firebase:') || key.includes('firebase')) {
        localStorage.removeItem(key)
      }
    })

    // Clear Firebase IndexedDB
    if ('indexedDB' in window) {
      const databases = await indexedDB.databases()
      const firebaseDbs = databases.filter(
        db =>
          db.name.includes('firebase') ||
          db.name.includes('firestore') ||
          db.name.includes('auth')
      )

      await Promise.all(
        firebaseDbs.map(db => {
          return new Promise((resolve, reject) => {
            const deleteReq = indexedDB.deleteDatabase(db.name)
            deleteReq.onsuccess = () => resolve()
            deleteReq.onerror = () => reject(deleteReq.error)
          })
        })
      )
    }

    console.log('✅ Firebase cache cleared')
    console.log('💡 You may need to sign in again')
  } catch (error) {
    console.error('❌ Error clearing Firebase cache:', error)
  }
}

/**
 * Clear only PWA cache
 */
window.clearPWACache = async function () {
  console.log('📱 Clearing PWA cache...')

  try {
    // Clear service worker cache
    if ('serviceWorker' in navigator && 'caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ PWA cache cleared')
    }

    // Unregister service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map(reg => reg.unregister()))
      console.log('✅ Service Workers unregistered')
    }

    console.log('✅ PWA cache cleared')
    console.log('💡 Refresh the page to reload without cache')
  } catch (error) {
    console.error('❌ Error clearing PWA cache:', error)
  }
}

/**
 * Force app reload with cache bypass
 */
window.hardReload = function () {
  console.log('🔄 Performing hard reload...')
  // Force reload from server, bypassing cache
  window.location.reload(true)
}

/**
 * Show cache information
 */
window.showCacheInfo = async function () {
  console.log('📊 Cache Information:')

  // localStorage info
  const localStorageSize = JSON.stringify(localStorage).length
  console.log(
    `📦 localStorage: ${localStorageSize} bytes, ${Object.keys(localStorage).length} keys`
  )

  // sessionStorage info
  const sessionStorageSize = JSON.stringify(sessionStorage).length
  console.log(
    `📦 sessionStorage: ${sessionStorageSize} bytes, ${Object.keys(sessionStorage).length} keys`
  )

  // IndexedDB info
  if ('indexedDB' in window) {
    const databases = await indexedDB.databases()
    console.log(`🗄️ IndexedDB: ${databases.length} databases`)
    databases.forEach(db =>
      console.log(`  - ${db.name} (version: ${db.version})`)
    )
  }

  // Service Worker cache info
  if ('serviceWorker' in navigator && 'caches' in window) {
    const cacheNames = await caches.keys()
    console.log(`💾 Service Worker Caches: ${cacheNames.length}`)
    cacheNames.forEach(name => console.log(`  - ${name}`))
  }

  // Service Worker registrations
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    console.log(`⚙️ Service Worker Registrations: ${registrations.length}`)
    registrations.forEach(reg => console.log(`  - ${reg.scope}`))
  }
}

// Auto-run cache info on load
console.log('🔧 Cache utilities loaded!')
console.log('Available functions:')
console.log('  - clearAppCache() - Clear all cache')
console.log('  - clearFirebaseCache() - Clear Firebase cache only')
console.log('  - clearPWACache() - Clear PWA cache only')
console.log('  - hardReload() - Force reload with cache bypass')
console.log('  - showCacheInfo() - Show current cache information')
console.log('')
console.log('💡 Tip: Run showCacheInfo() to see current cache status')
