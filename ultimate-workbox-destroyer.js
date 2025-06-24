/**
 * ULTIMATE WORKBOX & SERVICE WORKER DESTROYER
 *
 * Paste this entire script into your Chrome console to completely
 * eliminate all Workbox traces and fix mounting issues.
 */

const destroyWorkboxCompletely = async () => {
  console.log('🔥 ULTIMATE WORKBOX DESTROYER - Starting...')
  console.log('=' * 60)

  // STEP 1: Kill all service workers (including scope variations)
  console.log('1️⃣ Destroying ALL service workers...')
  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    console.log(`Found ${registrations.length} service worker registrations`)

    for (const registration of registrations) {
      console.log('🔫 Killing SW:', registration.scope)
      await registration.unregister()

      // Force terminate active service worker
      if (registration.active) {
        registration.active.postMessage({ action: 'SKIP_WAITING' })
      }
    }

    // Double-check - sometimes they hide
    setTimeout(async () => {
      const remaining = await navigator.serviceWorker.getRegistrations()
      if (remaining.length > 0) {
        console.warn('🚨 STUBBORN SERVICE WORKERS DETECTED!')
        remaining.forEach(reg => {
          console.log('🔫 Force killing:', reg.scope)
          reg.unregister()
        })
      }
    }, 1000)

    console.log('✅ Service workers destroyed')
  } catch (error) {
    console.error('❌ SW destruction error:', error)
  }

  // STEP 2: Nuclear cache deletion
  console.log('2️⃣ Nuclear cache deletion...')
  try {
    const cacheNames = await caches.keys()
    console.log(`Found ${cacheNames.length} caches:`, cacheNames)

    // Delete every single cache
    await Promise.all(
      cacheNames.map(async cacheName => {
        console.log('💥 Deleting cache:', cacheName)
        await caches.delete(cacheName)
      })
    )

    console.log('✅ All caches nuked')
  } catch (error) {
    console.error('❌ Cache deletion error:', error)
  }

  // STEP 3: Obliterate localStorage
  console.log('3️⃣ Obliterating localStorage...')
  try {
    const keysToDelete = []

    // Find all workbox/service worker related keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (
        key &&
        (key.includes('workbox') ||
          key.includes('sw-') ||
          key.includes('pwa') ||
          key.includes('service-worker') ||
          key.includes('cache') ||
          key.includes('preorder') ||
          key.startsWith('wb-') ||
          key.includes('registration') ||
          key.includes('update') ||
          key.includes('version'))
      ) {
        keysToDelete.push(key)
      }
    }

    keysToDelete.forEach(key => {
      localStorage.removeItem(key)
      console.log('🗑️ Removed localStorage:', key)
    })

    console.log(`✅ Removed ${keysToDelete.length} localStorage entries`)
  } catch (error) {
    console.error('❌ localStorage cleanup error:', error)
  }

  // STEP 4: Scorched earth sessionStorage
  console.log('4️⃣ Scorched earth sessionStorage...')
  try {
    sessionStorage.clear()
    console.log('✅ sessionStorage obliterated')
  } catch (error) {
    console.error('❌ sessionStorage error:', error)
  }

  // STEP 5: IndexedDB destruction
  console.log('5️⃣ IndexedDB destruction...')
  try {
    if ('indexedDB' in window && indexedDB.databases) {
      const databases = await indexedDB.databases()

      databases.forEach(db => {
        if (
          db.name &&
          (db.name.includes('workbox') ||
            db.name.includes('sw') ||
            db.name.includes('cache') ||
            db.name.includes('preorder'))
        ) {
          console.log('💥 Found Workbox indexedDB:', db.name)
          // Schedule for deletion (requires full page reload to take effect)
          indexedDB.deleteDatabase(db.name)
        }
      })
    }
    console.log('✅ IndexedDB cleanup scheduled')
  } catch (error) {
    console.log('⚠️ IndexedDB check failed:', error)
  }

  // STEP 6: Clear all possible caches again (in case new ones appeared)
  console.log('6️⃣ Final cache sweep...')
  try {
    const finalCaches = await caches.keys()
    if (finalCaches.length > 0) {
      console.log('🚨 Found survivor caches:', finalCaches)
      await Promise.all(finalCaches.map(cache => caches.delete(cache)))
    }
    console.log('✅ Final cache sweep complete')
  } catch (error) {
    console.error('❌ Final sweep error:', error)
  }

  // STEP 7: Check Vue app mounting
  console.log('7️⃣ Checking Vue app mounting...')
  const appElement = document.getElementById('app')
  if (appElement) {
    console.log('✅ Found app element:', appElement)
    console.log('   - innerHTML length:', appElement.innerHTML.length)
    console.log('   - Children count:', appElement.children.length)

    if (appElement.innerHTML.length === 0) {
      console.warn('🚨 App element is EMPTY - Vue not mounted!')
      console.log('💡 Check console for Vue errors')
    } else {
      console.log('✅ App element has content - Vue appears mounted')
    }
  } else {
    console.error('❌ No #app element found!')
  }

  // STEP 8: Final verification
  console.log('8️⃣ Final verification...')
  setTimeout(async () => {
    const finalSWs = await navigator.serviceWorker.getRegistrations()
    const finalCaches = await caches.keys()

    console.log('🔍 FINAL STATUS:')
    console.log(`   Service Workers: ${finalSWs.length}`)
    console.log(`   Caches: ${finalCaches.length}`)

    if (finalSWs.length === 0 && finalCaches.length === 0) {
      console.log('🎉 SUCCESS: Workbox completely destroyed!')
    } else {
      console.warn('⚠️ Some traces may remain:', {
        sws: finalSWs,
        caches: finalCaches,
      })
    }

    console.log('💡 NOW: Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)')
    console.log('💡 THEN: Check if Vue app mounts properly')
  }, 2000)

  console.log('🔥 WORKBOX DESTRUCTION COMPLETE!')
  console.log('⚡ Preparing for hard refresh...')
}

// Execute the destroyer
destroyWorkboxCompletely()

// Also check for any lingering workbox references
setTimeout(() => {
  // Check for workbox in global scope
  if (typeof workbox !== 'undefined') {
    console.warn('🚨 WORKBOX STILL IN GLOBAL SCOPE!')
    try {
      delete window.workbox
      console.log('✅ Deleted global workbox')
    } catch (e) {
      console.error('❌ Could not delete global workbox')
    }
  }

  // Check for __WB_MANIFEST
  if (typeof __WB_MANIFEST !== 'undefined') {
    console.warn('🚨 __WB_MANIFEST STILL EXISTS!')
    try {
      delete window.__WB_MANIFEST
      console.log('✅ Deleted __WB_MANIFEST')
    } catch (e) {
      console.error('❌ Could not delete __WB_MANIFEST')
    }
  }

  console.log('🎯 Ultimate cleanup complete!')
}, 3000)
