// PWA Registration utility - simplified and reliable
// Uses manual registration with proper vite-plugin-pwa compatibility

let updateAvailableCallback = null
let swRegistration = null

export function registerPWA(onUpdateAvailable) {
  updateAvailableCallback = onUpdateAvailable

  // Only register in production and if service workers are supported
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) {
    console.log('PWA not available in development mode')
    return
  }

  // Use setTimeout to ensure Vue is fully initialized
  setTimeout(async () => {
    try {
      console.log('🔄 Registering PWA service worker...')

      // Manual service worker registration compatible with vite-plugin-pwa
      swRegistration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      })

      console.log('✅ Service Worker registered successfully')

      // Set up update detection
      setupUpdateDetection()

      // Check for updates when page regains focus
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && swRegistration) {
          console.log('🔄 Page visible again, checking for updates...')
          swRegistration.update().catch(error => {
            console.error('❌ Update check failed:', error)
          })
        }
      })
    } catch (error) {
      console.error('❌ Service worker registration failed:', error)
    }
  }, 1000)
}

function setupUpdateDetection() {
  if (!swRegistration) return

  // Listen for new service worker installations
  swRegistration.addEventListener('updatefound', () => {
    const newWorker = swRegistration.installing

    if (newWorker) {
      console.log('🔍 New service worker detected, monitoring installation...')

      newWorker.addEventListener('statechange', () => {
        console.log(`SW state changed to: ${newWorker.state}`)

        if (
          newWorker.state === 'installed' &&
          navigator.serviceWorker.controller
        ) {
          console.log('🚀 Update available! New content is ready to install.')
          if (updateAvailableCallback) {
            updateAvailableCallback()
          }
        }
      })
    }
  })

  // Check for existing waiting service worker
  if (swRegistration.waiting) {
    console.log(
      '⚡ Service worker already waiting - immediate update available'
    )
    if (updateAvailableCallback) {
      updateAvailableCallback()
    }
  }
}

export async function updateApp() {
  console.log('🔄 Initiating app update process...')

  try {
    // The simplified and most reliable approach:
    // 1. Send skip waiting message to activate new SW
    // 2. Clear caches to ensure fresh content
    // 3. Reload the page

    if (swRegistration && swRegistration.waiting) {
      console.log('📤 Activating new service worker...')
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' })
    }

    // Clear all caches for fresh content
    console.log('🧹 Clearing caches...')
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Caches cleared')
    }

    // Give the service worker a moment to activate, then reload
    setTimeout(() => {
      console.log('🔄 Reloading page with fresh content...')
      window.location.reload()
    }, 500)
  } catch (error) {
    console.error('❌ Update process failed:', error)
    performHardRefresh()
  }
}

function performHardRefresh() {
  console.log('🔄 Performing hard refresh with complete cache bypass...')

  try {
    // Clear caches first
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name)
        })
      })
    }

    // Use location.replace with cache-busting parameters
    const url = new URL(window.location.href)
    url.searchParams.set('_cb', Date.now().toString())
    url.searchParams.set('_refresh', 'hard')

    console.log('🔄 Redirecting to:', url.href)
    window.location.replace(url.href)
  } catch (e) {
    console.error('❌ Hard refresh failed:', e)
    // Last resort
    window.location.reload(true)
  }
}

// Clean up function for component unmounting
export function cleanup() {
  updateAvailableCallback = null
  swRegistration = null
}

// Force clear stuck PWA state - simplified
export async function clearStuckPWAState() {
  console.log('🧹 Clearing stuck PWA state...')

  try {
    // Clear all caches
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Cleared caches:', cacheNames)
    }

    console.log('✅ PWA state cleared successfully')
    return true
  } catch (error) {
    console.error('❌ Failed to clear PWA state:', error)
    return false
  }
}
