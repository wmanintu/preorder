<template>
  <v-menu>
    <template v-slot:activator="{ props }">
      <v-btn
        icon
        v-bind="props"
        :loading="userLoading"
        class="user-avatar-button"
      >
        <v-avatar color="grey-lighten-4">
          <v-img v-if="userPhotoURL" :src="userPhotoURL" alt="Profile Photo" />
          <v-icon v-else color="grey-darken-1">mdi-account</v-icon>
        </v-avatar>
      </v-btn>
    </template>

    <v-list>
      <!-- User Info Header -->
      <v-list-item class="px-4 py-3">
        <div class="d-flex flex-column align-start">
          <div class="d-flex align-center mb-2">
            <span class="font-weight-medium text-body-1 mr-2">
              {{ user?.displayName || 'Anonymous User' }}
            </span>
            <v-chip
              :color="user?.emailVerified ? 'success' : 'warning'"
              size="x-small"
              variant="tonal"
            >
              {{ user?.emailVerified ? 'Verified' : 'Unverified' }}
            </v-chip>
          </div>

          <div class="text-caption text-medium-emphasis">
            {{ user?.email || 'No email' }}
          </div>
        </div>
      </v-list-item>

      <v-divider></v-divider>

      <!-- Menu Items -->
      <v-list-item
        prepend-icon="mdi-account-circle"
        title="Profile"
        @click="goToUserProfile"
      ></v-list-item>

      <v-list-item
        prepend-icon="mdi-logout"
        title="Sign Out"
        :loading="signOutLoading"
        :disabled="signOutLoading"
        @click="signOut"
      >
        <template v-slot:title>
          {{ signOutLoading ? 'Signing Out...' : 'Sign Out' }}
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script>
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { signOut as firebaseSignOut } from 'firebase/auth'
import { auth } from '@/config/firebase'

export default {
  name: 'UserAvatar',
  setup() {
    const store = useStore()
    const router = useRouter()

    // Get user from Vuex store using computed
    const user = computed(() => store.getters['Users/getUser'])
    const userLoading = computed(() => store.getters['Users/getLoading'])

    // Sign out loading state
    const signOutLoading = ref(false)

    // Get user photo URL from Firestore photo_url or Firebase Auth photoURL
    const userPhotoURL = computed(() => {
      const currentUser = user.value
      // Check Firestore first (from user collection document)
      if (currentUser?.photo_url) {
        return currentUser.photo_url
      }
      // Fallback to Firebase Auth photoURL
      if (currentUser?.photoURL) {
        return currentUser.photoURL
      }
      return null
    })

    // Method to navigate to user profile
    const goToUserProfile = () => {
      router.push({ name: 'user-profile' })
    }

    // Method to sign out user
    const signOut = async () => {
      // Prevent multiple sign out attempts
      if (signOutLoading.value) {
        return
      }

      signOutLoading.value = true

      try {
        console.log('🚪 User initiated sign out from avatar menu')

        // Clear Vuex store state first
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

        // Sign out from Firebase Auth (without terminating Firestore)
        console.log('🔐 Signing out from Firebase Auth...')
        await firebaseSignOut(auth)
        console.log('✅ Firebase Auth sign out successful')

        // Clear specific localStorage items
        console.log('🧹 Clearing localStorage...')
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

        // Wait a moment for cleanup to complete
        await new Promise(resolve => setTimeout(resolve, 300))

        // Navigate to login with fallback
        console.log('🔄 Redirecting to login...')

        try {
          await router.push({ name: 'login' })
        } catch (routerError) {
          console.log(
            'Router navigation failed, using location redirect:',
            routerError
          )
          // Fallback to direct location change
          window.location.href = '/'
        }
      } catch (error) {
        console.error('❌ Error signing out:', error)

        // Reset loading state on error
        signOutLoading.value = false

        // Even if sign out fails, try to redirect to login
        try {
          await router.push({ name: 'login' })
        } catch (routerError) {
          console.log('Fallback redirect using location')
          window.location.href = '/'
        }
      }
      // Note: We don't reset signOutLoading.value = false on success
      // because the page will redirect, so the component will unmount
    }

    return {
      user,
      userLoading,
      userPhotoURL,
      signOutLoading,
      goToUserProfile,
      signOut,
    }
  },
}
</script>
