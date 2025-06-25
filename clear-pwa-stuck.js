// Emergency script to clear stuck PWA state
// Run this in browser console if update prompt is stuck

;(async function clearStuckPWA() {
  console.log('🧹 Emergency PWA state clearing...')

  try {
    // Clear localStorage flags
    localStorage.removeItem('pwa-last-update-check')
    console.log('✅ Cleared localStorage flags')

    // Clear all caches
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      console.log('📦 Found caches:', cacheNames)

      await Promise.all(
        cacheNames.map(async name => {
          await caches.delete(name)
          console.log(`✅ Deleted cache: ${name}`)
        })
      )
    }

    // Unregister all service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      console.log('🔧 Found service workers:', registrations.length)

      await Promise.all(
        registrations.map(async reg => {
          await reg.unregister()
          console.log(`✅ Unregistered SW: ${reg.scope}`)
        })
      )
    }

    // Clear other storage
    localStorage.clear()
    sessionStorage.clear()
    console.log('✅ Cleared all storage')

    console.log('🎉 PWA state cleared! Reloading...')

    // Force reload with cache bypass
    setTimeout(() => {
      window.location.href =
        window.location.protocol +
        '//' +
        window.location.host +
        window.location.pathname +
        '?emergency_clear=' +
        Date.now()
    }, 1000)
  } catch (error) {
    console.error('❌ Emergency clear failed:', error)
    alert('Emergency clear failed. Try manually clearing browser data.')
  }
})()
