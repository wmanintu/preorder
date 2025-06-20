<template>
  <v-container class="fill-height" style="">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" lg="4">
        <div class="text-center pa-8">
          <!-- Title -->
          <div
            class="text-h1 font-weight-bold text-primary mb-2 d-sm-none"
            style="line-height: 0.9"
          >
            Pre<br />Order
          </div>
          <div
            class="text-h2 font-weight-bold text-primary mb-2 d-none d-sm-block d-md-none"
            style="line-height: 0.9"
          >
            Pre<br />Order
          </div>
          <div
            class="display-1 font-weight-bold text-primary mb-2 d-none d-md-block"
            style="line-height: 0.9"
          >
            Pre<br />Order
          </div>

          <!-- Subtitle -->
          <div class="text-h6 text-medium-emphasis mb-8">
            Real-time collaborative ordering
          </div>

          <!-- Login Section -->
          <div>
            <v-btn
              color="#1877f2"
              @click="handleSignInFacebook"
              :loading="userLoading"
              :disabled="userLoading"
              size="x-large"
              block
              class="text-white font-weight-medium"
              prepend-icon="mdi-facebook"
              height="56"
            >
              {{ userLoading ? 'Signing in...' : 'Sign in with Facebook' }}
            </v-btn>

            <div
              v-if="!userLoading"
              class="text-body-2 text-medium-emphasis text-center mt-4"
            >
              Sign in to create and manage preorders
            </div>
          </div>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapGetters, mapActions } from 'vuex'
import { auth } from '../config/firebase'
import {
  FacebookAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
} from 'firebase/auth'
import userApi from '../api/user.js'
import { useToast } from 'vue-toastification'

export default {
  setup() {
    // Create a toast instance
    const toast = useToast()
    return { toast }
  },
  computed: {
    ...mapGetters({
      userLoading: 'Users/getLoading',
    }),
  },
  async mounted() {
    // Check if user is already authenticated and redirect if needed
    if (auth.currentUser) {
      console.log('User already authenticated, redirecting to menu-list')
      this.$router.replace({ name: 'menu-list' })
      return
    }

    // Only check for redirect result, don't set up another auth listener
    try {
      const redirectResult = await getRedirectResult(auth)
      if (redirectResult && redirectResult.user) {
        console.log('Redirect login successful:', redirectResult.user)

        // Handle user registration/login tracking
        try {
          await this.handleUserRegistration(redirectResult.user)
        } catch (registrationError) {
          console.error(
            'User registration failed after redirect:',
            registrationError
          )
          // Continue with login even if registration tracking fails
        }

        this.toast.success('Login successful!')
        // Manually redirect to menu-list
        this.$router.replace({ name: 'menu-list' })
      }
    } catch (error) {
      console.error('Redirect result error:', error)
      this.handleAuthError(error)
    }
  },
  methods: {
    ...mapActions({
      setUserLoading: 'Users/setLoading',
    }),

    async handleSignInFacebook() {
      if (this.userLoading) return // Prevent double clicks

      this.setUserLoading(true)

      try {
        const provider = new FacebookAuthProvider()
        provider.addScope('email')
        provider.addScope('public_profile')

        provider.setCustomParameters({
          display: 'popup',
        })

        if (this.isMobile()) {
          // Use redirect for mobile devices
          await signInWithRedirect(auth, provider)
          // Don't set loading to false here - page will redirect
        } else {
          // Use popup for desktop
          const result = await signInWithPopup(auth, provider)
          if (result && result.user) {
            console.log('Facebook login result:', result.user)

            // Handle user registration/login tracking
            try {
              await this.handleUserRegistration(result.user)
            } catch (registrationError) {
              console.error('User registration failed:', registrationError)
              // Continue with login even if registration tracking fails
            }

            this.toast.success('Login successful!')
            // Manually redirect to menu-list after successful login
            this.$router.replace({ name: 'menu-list' })
          } else {
            console.error('Facebook login failed: No user data received')
            this.toast.error('Login failed. Please try again.')
          }
        }
      } catch (error) {
        this.handleAuthError(error)
      } finally {
        // Only reset loading if we're still on the login page
        if (this.$route.name === 'login') {
          this.setUserLoading(false)
        }
      }
    },

    handleAuthError(error) {
      this.setUserLoading(false)
      console.error('Auth error:', error)

      let errorMessage = 'Login failed. Please try again.'

      switch (error.code) {
        case 'auth/popup-blocked':
          errorMessage = 'Popup was blocked. Please allow popups and try again.'
          break
        case 'auth/popup-closed-by-user':
          errorMessage = 'Login cancelled by user.'
          break
        case 'auth/account-exists-with-different-credential':
          errorMessage = 'An account already exists with this email address.'
          break
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your connection.'
          break
        case 'auth/invalid-api-key':
          errorMessage = 'Invalid API key. Please check your configuration.'
          break
        default:
          errorMessage = error.message || errorMessage
      }

      this.toast.error(errorMessage)
    },

    isMobile() {
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      )
    },

    async handleUserRegistration(user) {
      try {
        // Check if user exists in Firestore
        const userDoc = await userApi.getUser(user.uid)

        if (!userDoc.exists()) {
          // First time login - create user document
          console.log('First time login - creating user document')
          const userData = {
            created_at: new Date().toISOString(),
            display_name: user.displayName || 'Facebook User',
            facebook_id: user.uid,
            last_login: new Date().toISOString(),
            photo_url: null, // Will be set when user uploads photo
            updated_date: new Date().toISOString(),
          }

          const createResult = await userApi.createUser(user.uid, userData)
          if (createResult && createResult.success) {
            console.log('User document created successfully')
            this.toast.success('Welcome! Your account has been created.')
          } else {
            console.warn('User creation result was unexpected:', createResult)
          }
        } else {
          // Existing user - update last login
          console.log('Existing user - updating last login')
          const updateResult = await userApi.updateLastLogin(user.uid)
          if (updateResult && updateResult.success) {
            console.log('Last login updated successfully')
          } else {
            console.warn(
              'Last login update result was unexpected:',
              updateResult
            )
          }
        }
      } catch (error) {
        console.error('Error handling user registration:', error)
        // Don't throw error to prevent login flow from breaking
      }
    },
  },
}
</script>
