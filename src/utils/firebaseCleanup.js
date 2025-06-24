/**
 * Firebase Connection Cleanup Utility
 *
 * This utility properly terminates all Firebase connections
 * to prevent WebChannel errors during sign out.
 */

import { auth } from '@/config/firebase'
import { terminate } from 'firebase/firestore'
import { db } from '@/config/firebase'

/**
 * Comprehensive Firebase cleanup to prevent WebChannel errors
 */
export const cleanupFirebaseConnections = async () => {
  console.log('🧹 Starting Firebase connection cleanup...')

  try {
    // Step 1: Terminate Firestore connections
    console.log('📡 Terminating Firestore connections...')

    // This will cleanly close all active WebChannel connections
    await terminate(db)
    console.log('✅ Firestore connections terminated')

    // Step 2: Wait for connections to fully close
    console.log('⏳ Waiting for connections to close...')
    await new Promise(resolve => setTimeout(resolve, 500))

    console.log('✅ Firebase cleanup complete')
  } catch (error) {
    console.warn('⚠️ Error during Firebase cleanup:', error)
    // Don't throw - we still want to proceed with sign out
  }
}

/**
 * Enhanced sign out with proper cleanup
 */
export const performCleanSignOut = async store => {
  console.log('🚪 Starting clean sign out process...')

  try {
    // Step 1: Clear Vuex store listeners first
    if (store) {
      console.log('🗄️ Clearing Vuex store listeners...')

      const modules = [
        { name: 'Users', action: 'clearUser' },
        { name: 'Menus', action: 'clearState' },
        { name: 'Orders', action: 'clearState' },
        { name: 'Consumers', action: 'clearState' },
        { name: 'Items', action: 'clearState' },
      ]

      for (const module of modules) {
        try {
          await store.dispatch(`${module.name}/${module.action}`)
          console.log(`✅ ${module.name} module cleared`)
        } catch (error) {
          console.warn(`⚠️ Could not clear ${module.name}:`, error.message)
        }
      }
    }

    // Step 2: Clean up Firebase connections
    await cleanupFirebaseConnections()

    // Step 3: Sign out from Firebase Auth
    console.log('🔐 Signing out from Firebase Auth...')
    const { signOut } = await import('firebase/auth')
    await signOut(auth)
    console.log('✅ Firebase Auth sign out successful')

    // Step 4: Clear local storage
    console.log('🧹 Clearing local storage...')
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (
        key &&
        (key.includes('preorder') ||
          key.includes('user') ||
          key.includes('auth') ||
          key.includes('firebase') ||
          key.includes('menu') ||
          key.includes('order'))
      ) {
        keysToRemove.push(key)
      }
    }

    keysToRemove.forEach(key => {
      localStorage.removeItem(key)
      console.log(`🗑️ Removed localStorage: ${key}`)
    })

    console.log('✅ Clean sign out complete!')
    return true
  } catch (error) {
    console.error('❌ Error during clean sign out:', error)

    // Even if cleanup fails, try to force sign out
    try {
      const { signOut } = await import('firebase/auth')
      await signOut(auth)
      console.log('⚠️ Forced Firebase sign out after cleanup error')
    } catch (signOutError) {
      console.error('❌ Failed to force sign out:', signOutError)
    }

    return false
  }
}

export default {
  cleanupFirebaseConnections,
  performCleanSignOut,
}
