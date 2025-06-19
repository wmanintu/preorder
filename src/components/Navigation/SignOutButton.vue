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
import { auth } from '@/config/firebase'
import { signOut } from 'firebase/auth'
export default {
  setup() {
    const signOutLoading = ref(false)

    // Handle sign out - Simple approach
    const handleSignOut = () => {
      console.log('Sign out clicked - immediate redirect')

      if (signOutLoading.value) {
        return
      }

      signOutLoading.value = true

      // Try to sign out in background, but don't wait
      signOut(auth).catch(error => {
        console.error('Background signOut error:', error)
      })

      // Immediately redirect
      console.log('Redirecting immediately...')
      window.location.href = '/'
    }

    return {
      signOutLoading,
      handleSignOut,
    }
  },
}
</script>

<style lang="scss" scoped></style>
