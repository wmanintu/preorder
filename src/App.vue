<template>
  <v-app class="d-flex flex-column" style="min-height: 100vh">
    <v-overlay
      v-if="userLoading"
      :model-value="userLoading"
      class="align-center justify-center"
    >
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      ></v-progress-circular>
      <div class="mt-4">Loading...</div>
    </v-overlay>

    <!-- Main app content -->
    <template v-if="!userLoading">
      <Navigation v-if="showNav" />

      <v-main class="flex-grow-1">
        <router-view></router-view>
      </v-main>

      <!-- <Footer v-if="showFooter" /> -->
    </template>

    <!-- PWA Update Prompt - Always rendered, controlled by internal state -->
    <PWAUpdatePrompt />
  </v-app>
</template>

<script>
import { mapActions, mapState } from 'vuex'
import { auth } from './config/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import Navigation from './components/Navigation/index.vue'
import Footer from './components/Footer.vue'
import PWAUpdatePrompt from './components/PWAUpdatePrompt.vue'
import userApi from './api/user.js'

export default {
  components: { Navigation, Footer, PWAUpdatePrompt },
  computed: {
    ...mapState('Users', ['user', 'loading']),
    showNav() {
      if (!this.$route) return false
      const guestPages = [
        'login',
        'register',
        'forgot-password',
        'reset-password',
      ]
      return !guestPages.includes(this.$route.name)
    },
    showFooter() {
      // Hide footer on guest pages (login, register, forgot-password, reset-password)
      if (!this.$route) return false
      const guestPages = [
        'login',
        'register',
        'forgot-password',
        'reset-password',
      ]
      return !guestPages.includes(this.$route.name)
    },
    userLoading() {
      return this.loading
    },
  },
  mounted() {
    // Use mounted instead of created to ensure DOM is ready
    this.initAuth()
  },
  methods: {
    ...mapActions({
      setUser: 'Users/setUser',
      setUserLoading: 'Users/setLoading',
    }),
    initAuth() {
      this.setUserLoading(true)

      // Failsafe: Clear loading state after 5 seconds to prevent indefinite loading
      const loadingTimeout = setTimeout(() => {
        console.warn('⚠️ Auth initialization timeout - clearing loading state')
        this.setUserLoading(false)
      }, 5000)

      // Single auth state listener
      const unsubscribe = onAuthStateChanged(auth, async user => {
        console.log(
          '🔄 Auth state changed:',
          user ? 'authenticated' : 'not authenticated'
        )

        // Clear the timeout since auth state changed
        clearTimeout(loadingTimeout)

        if (user) {
          console.log('Auth state changed - user data:', {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
          })

          // Fetch additional user data from Firestore if needed
          let displayName = user.displayName
          if (!displayName) {
            try {
              const userDoc = await userApi.getUser(user.uid)
              if (userDoc.exists()) {
                const userData = userDoc.data()
                displayName =
                  userData.displayName || userData.display_name || 'User'
              }
            } catch (error) {
              console.warn('Could not fetch user data from Firestore:', error)
              displayName = 'User'
            }
          }

          this.setUser({
            uid: user.uid,
            id: user.uid,
            displayName: displayName,
            email: user.email,
            photoURL: user.photoURL,
          })
        } else {
          console.log('User signed out')
          this.setUser(null)
        }

        this.setUserLoading(false)
      })

      // Store unsubscribe function for cleanup
      this.$authUnsubscribe = unsubscribe
    },
  },
  beforeUnmount() {
    // Clean up auth listener
    if (this.$authUnsubscribe) {
      this.$authUnsubscribe()
    }
  },
}
</script>

<style scoped>
/* Custom styles if needed */
</style>
