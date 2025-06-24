<template>
  <v-container class="fill-height">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" lg="4">
        <div>
          <!-- Title -->
          <div
            class="text-h4 font-weight-bold text-primary mb-2"
            style="line-height: 0.9"
          >
            Pre<br />Order
          </div>

          <!-- Subtitle -->
          <div class="text-h6 text-medium-emphasis mb-2">
            Create your account
          </div>
          <div class="text-body-2 text-medium-emphasis mb-8">
            Join the real-time collaborative ordering platform
          </div>

          <!-- Registration Form -->
          <v-form ref="registerForm" @submit.prevent="handleSignUp">
            <v-text-field
              v-model="displayName"
              label="Display Name"
              type="text"
              variant="outlined"
              density="comfortable"
              :disabled="userLoading"
              :error-messages="displayNameError"
              required
              prepend-inner-icon="mdi-account"
              class="mb-4 register-input"
              @input="clearErrors"
            />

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
              class="mb-4 register-input"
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
              class="mb-4 register-input"
            />

            <v-text-field
              v-model="confirmPassword"
              label="Confirm Password"
              :type="showConfirmPassword ? 'text' : 'password'"
              variant="outlined"
              density="comfortable"
              :disabled="userLoading"
              :error-messages="confirmPasswordError"
              required
              prepend-inner-icon="mdi-lock-check"
              :append-inner-icon="
                showConfirmPassword ? 'mdi-eye' : 'mdi-eye-off'
              "
              @click:append-inner="showConfirmPassword = !showConfirmPassword"
              @input="clearErrors"
              class="mb-4 register-input"
            />

            <v-btn
              type="submit"
              color="primary"
              :loading="userLoading"
              :disabled="userLoading"
              block
              class="mb-4"
            >
              {{ userLoading ? 'Creating Account...' : 'Sign Up' }}
            </v-btn>
          </v-form>

          <div class="text-center">
            <span class="text-body-2 text-medium-emphasis">
              Already have an account?
              <a
                href="#"
                @click.prevent="$router.push({ name: 'login' })"
                class="text-primary text-decoration-none ml-1"
                :class="{ 'text-medium-emphasis': userLoading }"
                :style="{ pointerEvents: userLoading ? 'none' : 'auto' }"
              >
                Sign in here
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
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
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
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      showPassword: false,
      showConfirmPassword: false,

      // Validation errors (only shown after submit)
      displayNameError: '',
      emailError: '',
      passwordError: '',
      confirmPasswordError: '',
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
      this.displayNameError = ''
      this.emailError = ''
      this.passwordError = ''
      this.confirmPasswordError = ''
    },

    // Validate form fields (only called on submit)
    validateForm() {
      let isValid = true

      // Clear previous errors
      this.displayNameError = ''
      this.emailError = ''
      this.passwordError = ''
      this.confirmPasswordError = ''

      // Display name validation
      if (!this.displayName) {
        this.displayNameError = 'Display name is required'
        isValid = false
      } else if (this.displayName.length < 2) {
        this.displayNameError = 'Display name must be at least 2 characters'
        isValid = false
      } else if (this.displayName.length > 50) {
        this.displayNameError = 'Display name must be less than 50 characters'
        isValid = false
      }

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
      } else if (this.password.length > 128) {
        this.passwordError = 'Password must be less than 128 characters'
        isValid = false
      }

      // Confirm password validation
      if (!this.confirmPassword) {
        this.confirmPasswordError = 'Please confirm your password'
        isValid = false
      } else if (this.confirmPassword !== this.password) {
        this.confirmPasswordError = 'Passwords do not match'
        isValid = false
      }

      return isValid
    },

    async handleSignUp() {
      // Validate form only on submit
      if (!this.validateForm() || this.userLoading) {
        return
      }

      console.log('=== REGISTRATION DEBUG INFO ===')
      console.log('Starting registration process...')
      console.log('Email:', this.email)
      console.log('Email trimmed/lowercase:', this.email.trim().toLowerCase())
      console.log('Display name:', this.displayName)
      console.log('Password length:', this.password.length)
      console.log('===============================')

      this.setUserLoading(true)

      try {
        // Normalize email for consistency
        const cleanEmail = this.email.trim().toLowerCase()

        // Create user with email and password
        const result = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          this.password
        )

        if (result && result.user) {
          console.log('✅ User registration successful:', result.user)
          console.log('User UID:', result.user.uid)
          console.log('User email:', result.user.email)

          // Update user profile with display name
          try {
            await updateProfile(result.user, {
              displayName: this.displayName,
            })
            console.log('User profile updated with display name')
          } catch (profileError) {
            console.error('Error updating user profile:', profileError)
            // Continue with registration even if profile update fails
          }

          // Create user document in Firestore
          try {
            await this.createUserDocument(result.user)
          } catch (docError) {
            console.error('Error creating user document:', docError)
            // Continue with registration even if document creation fails
          }

          this.toast.success(
            'Account created successfully! Welcome to PreOrder!'
          )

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

    async createUserDocument(user) {
      try {
        const userData = {
          uid: user.uid,
          email: user.email, // Use the email from the Firebase user object
          displayName: this.displayName,
          created_date: new Date().toISOString(),
          updated_date: new Date().toISOString(),
          last_login: new Date().toISOString(),
        }

        console.log('Creating user document with data:', userData)

        const result = await userApi.createUser(user.uid, userData)
        if (result && result.success) {
          console.log('✅ User document created successfully')
        } else {
          console.warn('User document creation result was unexpected:', result)
        }
      } catch (error) {
        console.error('Error creating user document:', error)
        // Don't throw error to prevent registration flow from breaking
      }
    },

    handleAuthError(error) {
      this.setUserLoading(false)
      console.error('Registration error:', error)

      let errorMessage = 'Registration failed. Please try again.'

      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'An account with this email already exists.'
          break
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address.'
          break
        case 'auth/operation-not-allowed':
          errorMessage = 'Email/password accounts are not enabled.'
          break
        case 'auth/weak-password':
          errorMessage =
            'Password is too weak. Please choose a stronger password.'
          break
        case 'auth/network-request-failed':
          errorMessage = 'Network error. Please check your connection.'
          break
        default:
          errorMessage = error.message || errorMessage
      }

      this.toast.error(errorMessage)
    },
  },
}
</script>

<style scoped>
/* Add spacing between prepend-inner-icon and input text */
.register-input :deep(.v-field__prepend-inner) {
  padding-right: 12px;
}

/* Add spacing between append-inner-icon and input text */
.register-input :deep(.v-field__append-inner) {
  padding-left: 12px;
}

/* Adjust input padding for balanced spacing */
.register-input :deep(.v-field__input) {
  padding-left: 8px;
  padding-right: 8px;
}

/* Adjust icon color for better visual hierarchy */
.register-input :deep(.v-field__prepend-inner .v-icon) {
  opacity: 0.7;
}

.register-input :deep(.v-field__append-inner .v-icon) {
  opacity: 0.7;
}
</style>
