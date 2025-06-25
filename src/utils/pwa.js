// PWA Registration utility with enhanced cache busting
// Follows modern PWA best practices for update management

let updateAvailableCallback = null
let swRegistration = null
let updateCheckInterval = null

export function registerPWA(onUpdateAvailable) {
  updateAvailableCallback = onUpdateAvailable

  // Only register in production and if service workers are supported
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) {
    console.log('PWA not available in development mode')
    return
  }

  // Check for stuck update prompt and clear if needed
  const lastUpdateCheck = localStorage.getItem('pwa-last-update-check')
  const now = Date.now()
  if (lastUpdateCheck && now - parseInt(lastUpdateCheck) < 60000) {
    console.log('⚠️  Recent update check detected, skipping to prevent loops')
    return
  }

  // Use setTimeout to ensure Vue is fully initialized
  setTimeout(async () => {
    try {
      // Manual service worker registration with aggressive update checking
      swRegistration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none', // Always check network for SW updates
      })

      console.log('Service Worker registered successfully:', swRegistration)

      // Set up comprehensive update detection
      setupUpdateDetection()

      // Initial update check with delay to avoid immediate loops
      setTimeout(async () => {
        await checkForUpdates()
      }, 5000)

      // Set up periodic update checks with exponential backoff
      setupPeriodicUpdateChecks()

      // Check for updates when page regains focus
      setupVisibilityChangeListener()
    } catch (error) {
      console.error('Service worker registration failed:', error)
    }
  }, 1000)
}

function setupUpdateDetection() {
  // Listen for new service worker installations
  swRegistration.addEventListener('updatefound', () => {
    const newWorker = swRegistration.installing

    if (newWorker) {
      console.log('🔍 New service worker detected, monitoring installation...')

      newWorker.addEventListener('statechange', () => {
        console.log(`SW state changed to: ${newWorker.state}`)

        if (newWorker.state === 'installed') {
          if (navigator.serviceWorker.controller) {
            // Update available - new content is ready
            console.log('🚀 Update available! New content is ready to install.')
            triggerUpdatePrompt()
          } else {
            // First install
            console.log('📱 PWA installed successfully - first time setup')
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
    triggerUpdatePrompt()
  }
}

function setupPeriodicUpdateChecks() {
  let checkInterval = 30000 // Start with 30 seconds
  const maxInterval = 300000 // Max 5 minutes

  const scheduleNextCheck = () => {
    updateCheckInterval = setTimeout(async () => {
      await checkForUpdates()

      // Exponential backoff for less intrusive checking
      checkInterval = Math.min(checkInterval * 1.2, maxInterval)
      scheduleNextCheck()
    }, checkInterval)
  }

  scheduleNextCheck()
}

function setupVisibilityChangeListener() {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && swRegistration) {
      console.log('🔄 Page visible again, checking for updates...')
      checkForUpdates()
    }
  })
}

async function checkForUpdates() {
  if (!swRegistration) return

  try {
    console.log('🔍 Checking for service worker updates...')
    await swRegistration.update()
  } catch (error) {
    console.error('❌ Update check failed:', error)
  }
}

function triggerUpdatePrompt() {
  // Store timestamp to prevent rapid re-triggers
  localStorage.setItem('pwa-last-update-check', Date.now().toString())

  if (updateAvailableCallback) {
    console.log('🔔 Triggering update prompt')
    updateAvailableCallback()
  }
}

export async function updateApp() {
  console.log('🔄 Initiating app update process...')

  // Clear periodic update checks during update
  if (updateCheckInterval) {
    clearTimeout(updateCheckInterval)
    updateCheckInterval = null
  }

  // Clear the timestamp to allow future updates
  localStorage.removeItem('pwa-last-update-check')

  try {
    // First, clear all caches before updating
    console.log('🧹 Clearing caches before update...')
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames.map(name => {
          console.log(`🗑️ Deleting cache: ${name}`)
          return caches.delete(name)
        })
      )
      console.log('✅ All caches cleared')
    }

    // Then handle service worker update
    if (swRegistration && swRegistration.waiting) {
      console.log('📤 Sending SKIP_WAITING to activate new service worker')

      // Send message to waiting service worker
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' })

      // Wait for controller change with timeout
      await waitForControllerChange()
    } else {
      console.log('⚠️ No waiting service worker found, performing hard refresh')
      performHardRefresh()
    }
  } catch (error) {
    console.error('❌ Update process failed:', error)
    performHardRefresh()
  }
}

function waitForControllerChange() {
  return new Promise(resolve => {
    let resolved = false

    const onControllerChange = async () => {
      if (!resolved) {
        resolved = true
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          onControllerChange
        )
        console.log('✅ New service worker is now controlling the page')
        await performSoftRefresh()
        resolve()
      }
    }

    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange
    )

    // Fallback timeout with hard refresh
    setTimeout(() => {
      if (!resolved) {
        resolved = true
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          onControllerChange
        )
        console.log('⏰ Controller change timeout - performing hard refresh')
        performHardRefresh()
        resolve()
      }
    }, 3000) // Increased timeout to 3 seconds
  })
}

async function performSoftRefresh() {
  // Soft refresh - preserves some browser state but clears PWA caches
  console.log('🔄 Performing soft refresh with cache clearing...')

  try {
    // Clear caches before soft refresh
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Caches cleared before soft refresh')
    }
  } catch (error) {
    console.error('⚠️ Cache clearing failed, proceeding with refresh:', error)
  }

  // Add cache-busting parameter
  const url = new URL(window.location.href)
  url.searchParams.set('_updated', Date.now().toString())

  window.location.href = url.href
}

function performHardRefresh() {
  // Hard refresh - completely reloads the page and clears cache
  console.log('🔄 Performing hard refresh with complete cache bypass...')

  try {
    // Method 1: Use location.replace with cache-busting parameters
    const url = new URL(window.location.href)
    url.searchParams.set('_cb', Date.now().toString()) // cache bust
    url.searchParams.set('_refresh', 'hard') // refresh indicator

    console.log('🔄 Redirecting to:', url.href)
    window.location.replace(url.href)
  } catch (e) {
    console.error('❌ Hard refresh method 1 failed:', e)

    try {
      // Method 2: Aggressive cache bypass
      window.location.href =
        window.location.protocol +
        '//' +
        window.location.host +
        window.location.pathname +
        '?_force=' +
        Date.now()
    } catch (e2) {
      console.error('❌ Hard refresh method 2 failed:', e2)
      // Method 3: Last resort
      window.location.reload(true)
    }
  }
}

// Clean up function for component unmounting
export function cleanup() {
  if (updateCheckInterval) {
    clearTimeout(updateCheckInterval)
    updateCheckInterval = null
  }
  updateAvailableCallback = null
}

// Force clear stuck PWA state
export async function clearStuckPWAState() {
  console.log('🧹 Clearing stuck PWA state...')

  try {
    // Clear localStorage flags
    localStorage.removeItem('pwa-last-update-check')

    // Clear all caches
    if ('caches' in window) {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map(name => caches.delete(name)))
      console.log('✅ Cleared caches:', cacheNames)
    }

    // Unregister all service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map(reg => reg.unregister()))
      console.log('✅ Unregistered service workers:', registrations.length)
    }

    console.log('✅ PWA state cleared successfully')
    return true
  } catch (error) {
    console.error('❌ Failed to clear PWA state:', error)
    return false
  }
}
