<template>
  <v-container class="fill-height" style="">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" lg="4">
        <div class="">
          <!-- Title -->
          <div
            class="text-h4 font-weight-bold text-primary mb-2"
            style="line-height: 0.9"
          >
            Pre<br />Order
          </div>

          <!-- Subtitle -->
          <div class="text-h6 text-medium-emphasis mb-8">
            Real-time collaborative ordering
          </div>

          <!-- Login Section -->
          <v-form ref="loginForm" @submit.prevent="handleSignIn">
            <v-text-field
              v-model="email"
              label="Email"
              type="email"
              variant="outlined"
              density="comfortable"
              :disabled="userLoading"
              :error-messages="emailError"
              required
              prepend-inner-icon="mdi-email"
              class="mb-4 login-input"
              @input="clearErrors"
            />

            <v-text-field
              v-model="password"
              label="Password"
              :type="showPassword ? 'text' : 'password'"
              variant="outlined"
              density="comfortable"
              :disabled="userLoading"
              :error-messages="passwordError"
              required
              prepend-inner-icon="mdi-lock"
              :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
              @click:append-inner="showPassword = !showPassword"
              @input="clearErrors"
              class="mb-4 login-input"
            />

            <v-btn
              type="submit"
              color="primary"
              :loading="userLoading"
              :disabled="userLoading"
              block
              class="font-weight-medium mb-4"
            >
              {{ userLoading ? 'Signing in...' : 'Sign In' }}
            </v-btn>
          </v-form>

          <div class="text-center">
            <span class="text-body-2 text-medium-emphasis">
              Don't have an account?
              <a
                href="#"
                @click.prevent="$router.push({ name: 'register' })"
                class="text-primary text-decoration-none ml-1"
                :class="{ 'text-medium-emphasis': userLoading }"
                :style="{ pointerEvents: userLoading ? 'none' : 'auto' }"
              >
                Sign up here
              </a>
            </span>
          </div>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapGetters, mapActions } from 'vuex'
import { auth } from '../config/firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'
import userApi from '../api/user.js'
import { useToast } from 'vue-toastification'

export default {
  setup() {
    // Create a toast instance
    const toast = useToast()
    return { toast }
  },
  data() {
    return {
      email: '',
      password: '',
      showPassword: false,

      // Validation errors (only shown after submit)
      emailError: '',
      passwordError: '',
    }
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
    }
  },
  methods: {
    ...mapActions({
      setUserLoading: 'Users/setLoading',
    }),

    // Clear validation errors when user starts typing
    clearErrors() {
      this.emailError = ''
      this.passwordError = ''
    },

    // Validate form fields (only called on submit)
    validateForm() {
      let isValid = true

      // Clear previous errors
      this.emailError = ''
      this.passwordError = ''

      // Email validation
      if (!this.email) {
        this.emailError = 'Email is required'
        isValid = false
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
        this.emailError = 'Email must be valid'
        isValid = false
      }

      // Password validation
      if (!this.password) {
        this.passwordError = 'Password is required'
        isValid = false
      } else if (this.password.length < 6) {
        this.passwordError = 'Password must be at least 6 characters'
        isValid = false
      }

      return isValid
    },

    async handleSignIn() {
      // Validate form only on submit
      if (!this.validateForm() || this.userLoading) {
        return
      }

      console.log('=== AUTHENTICATION DEBUG INFO ===')
      console.log('Starting sign in process...')
      console.log('Email:', this.email)
      console.log('Email trimmed:', this.email.trim())
      console.log('Email toLowerCase:', this.email.toLowerCase())
      console.log('Password length:', this.password.length)

      // Check Firebase auth instance
      console.log('Firebase auth instance:', auth)
      console.log('Firebase auth app:', auth.app)
      console.log('Firebase auth app name:', auth.app.name)
      console.log('=================================')

      this.setUserLoading(true)

      try {
        // Try with trimmed and lowercase email to prevent issues
        const cleanEmail = this.email.trim().toLowerCase()

        const result = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          this.password
        )

        if (result && result.user) {
          console.log('✅ Email login successful:', result.user)
          console.log('User UID:', result.user.uid)
          console.log('User email:', result.user.email)

          // Handle user login tracking
          try {
            await this.handleUserLogin(result.user)
          } catch (loginError) {
            console.error('User login tracking failed:', loginError)
            // Continue with login even if tracking fails
          }

          // Wait for auth state to be set by the listener, then redirect
          console.log('Waiting for auth state to be set...')
          setTimeout(() => {
            console.log('Redirecting to menu-list...')
            this.$router.replace({ name: 'menu-list' })
          }, 500)
        }
      } catch (error) {
        this.handleAuthError(error)
      } finally {
        this.setUserLoading(false)
      }
    },

    handleAuthError(error) {
      this.setUserLoading(false)
      console.error('Auth error:', error)
      console.error('Error code:', error.code)
      console.error('Error message:', error.message)

      let errorMessage = 'Login failed. Please try again.'

      switch (error.code) {
        case 'auth/user-not-found':
        case 'auth/invalid-credential':
        case 'auth/invalid-login-credentials':
          errorMessage =
            'Invalid email or password. Please check your credentials and try again.'
          break
        case 'auth/wrong-password':
          errorMessage = 'Incorrect password. Please try again.'
          break
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address format.'
          break
        case 'auth/user-disabled':
          errorMessage = 'This account has been disabled.'
          break
        case 'auth/too-many-requests':
          errorMessage = 'Too many failed attempts. Please try again later.'
          break
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your connection.'
          break
        case 'auth/weak-password':
          errorMessage = 'Password is too weak.'
          break
        case 'auth/email-already-in-use':
          errorMessage = 'An account with this email already exists.'
          break
        default:
          // For debugging purposes, show the actual error
          errorMessage =
            error.message || `Authentication failed (${error.code})`
          console.warn('Unhandled auth error code:', error.code)
      }

      this.toast.error(errorMessage)
    },

    async handleUserLogin(user) {
      try {
        // Update last login time
        const updateResult = await userApi.updateLastLogin(user.uid)
        if (updateResult && updateResult.success) {
          console.log('Last login updated successfully')
        } else {
          console.warn('Last login update result was unexpected:', updateResult)
        }
      } catch (error) {
        console.error('Error updating user login:', error)
        // Don't throw error to prevent login flow from breaking
      }
    },
  },
}
</script>

<style scoped>
/* Add spacing between prepend-inner-icon and input text */
.login-input :deep(.v-field__prepend-inner) {
  padding-right: 12px;
}

/* Add spacing between append-inner-icon and input text */
.login-input :deep(.v-field__append-inner) {
  padding-left: 12px;
}

/* Alternative: You can also adjust the input padding */
.login-input :deep(.v-field__input) {
  padding-left: 8px;
  padding-right: 8px;
}

/* Optional: Adjust icon color for better visual hierarchy */
.login-input :deep(.v-field__prepend-inner .v-icon) {
  opacity: 0.7;
}

.login-input :deep(.v-field__append-inner .v-icon) {
  opacity: 0.7;
}
</style>
