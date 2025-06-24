// PWA Registration utility
// This file handles PWA service worker registration safely

let updateAvailableCallback = null
let updateSW = null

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
      // Import PWA register function
      const { registerSW } = await import('virtual:pwa-register')

      updateSW = registerSW({
        onNeedRefresh() {
          console.log('New content available, prompting user to update')
          if (updateAvailableCallback) {
            updateAvailableCallback()
          }
        },
        onOfflineReady() {
          console.log('App ready to work offline')
        },
        onRegisterError(error) {
          console.error('Service worker registration failed:', error)
        },
      })
    } catch (error) {
      console.log('PWA registration failed:', error)
    }
  }, 1000)
}

export async function updateApp() {
  if (updateSW) {
    try {
      await updateSW(true)
      window.location.reload()
    } catch (error) {
      console.error('Failed to update app:', error)
      throw error
    }
  }
}
