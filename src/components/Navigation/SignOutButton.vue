<template>
  <div>
    <v-btn
      @click="handleSignOut"
      :loading="signOutLoading"
      :disabled="signOutLoading"
      variant="text"
      prepend-icon="mdi-logout"
      class="flex-shrink-0 d-none d-sm-flex"
    >
      {{ signOutLoading ? 'Signing Out...' : 'Sign Out' }}
    </v-btn>

    <!-- Sign Out Button (Mobile - Icon Only) -->
    <v-btn
      @click="handleSignOut"
      :loading="signOutLoading"
      :disabled="signOutLoading"
      variant="text"
      icon="mdi-logout"
      class="flex-shrink-0 d-sm-none"
      size="small"
    >
    </v-btn>
  </div>
</template>

<script>
import { ref } from 'vue'
import { performCleanSignOut } from '@/utils/firebaseCleanup'

export default {
  setup() {
    const signOutLoading = ref(false)

    // Enhanced sign out with proper Firebase cleanup
    const handleSignOut = async () => {
      console.log('🚪 Sign out clicked - starting enhanced logout process')

      if (signOutLoading.value) {
        return
      }

      signOutLoading.value = true

      try {
        // Use the enhanced cleanup utility
        const success = await performCleanSignOut(window.$store)

        if (success) {
          console.log('✅ Clean sign out successful - redirecting...')
        } else {
          console.warn('⚠️ Sign out completed with warnings - redirecting...')
        }

        // Wait a moment for cleanup to complete
        await new Promise(resolve => setTimeout(resolve, 300))

        // Navigate to login
        console.log('🔄 Redirecting to login...')

        if (window.$router) {
          try {
            await window.$router.push('/')
          } catch (routerError) {
            console.log(
              'Router navigation failed, using location:',
              routerError
            )
            window.location.href = '/'
          }
        } else {
          window.location.href = '/'
        }
      } catch (error) {
        console.error('❌ Sign out error:', error)

        // Reset loading state
        signOutLoading.value = false

        // Force redirect after cleanup attempt
        console.log('🔄 Forcing redirect after error...')

        // Clear what we can
        try {
          localStorage.clear()
          sessionStorage.clear()
        } catch (e) {
          console.log('Could not clear storage:', e)
        }

        // Force redirect
        setTimeout(() => {
          window.location.href = '/'
        }, 1000)
      }
    }

    return {
      signOutLoading,
      handleSignOut,
    }
  },
}
</script>

<style lang="scss" scoped></style>
