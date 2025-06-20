<template>
  <v-container class="fill-height">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" lg="4">
        <div class="text-center pa-8">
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
          <v-form
            ref="registerForm"
            v-model="formValid"
            @submit.prevent="handleSignUp"
          >
            <v-text-field
              v-model="displayName"
              label="Display Name"
              type="text"
              variant="outlined"
              density="comfortable"
              :rules="displayNameRules"
              :disabled="userLoading"
              required
              prepend-inner-icon="mdi-account"
              class="mb-4"
            />

            <v-text-field
              v-model="email"
              label="Email"
              type="email"
              variant="outlined"
              density="comfortable"
              :rules="emailRules"
              :disabled="userLoading"
              required
              prepend-inner-icon="mdi-email"
              class="mb-4"
            />

            <v-text-field
              v-model="password"
              label="Password"
              :type="showPassword ? 'text' : 'password'"
              variant="outlined"
              density="comfortable"
              :rules="passwordRules"
              :disabled="userLoading"
              required
              prepend-inner-icon="mdi-lock"
              :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
              @click:append-inner="showPassword = !showPassword"
              class="mb-4"
            />

            <v-text-field
              v-model="confirmPassword"
              label="Confirm Password"
              :type="showConfirmPassword ? 'text' : 'password'"
              variant="outlined"
              density="comfortable"
              :rules="confirmPasswordRules"
              :disabled="userLoading"
              required
              prepend-inner-icon="mdi-lock-check"
              :append-inner-icon="
                showConfirmPassword ? 'mdi-eye' : 'mdi-eye-off'
              "
              @click:append-inner="showConfirmPassword = !showConfirmPassword"
              class="mb-4"
            />

            <v-btn
              type="submit"
              color="primary"
              :loading="userLoading"
              :disabled="!formValid || userLoading"
              size="x-large"
              block
              class="font-weight-medium mb-4"
              height="56"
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
      formValid: false,
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      showPassword: false,
      showConfirmPassword: false,

      // Validation rules
      displayNameRules: [
        v => !!v || 'Display name is required',
        v =>
          (v && v.length >= 2) || 'Display name must be at least 2 characters',
        v =>
          (v && v.length <= 50) ||
          'Display name must be less than 50 characters',
      ],
      emailRules: [
        v => !!v || 'Email is required',
        v => /.+@.+\..+/.test(v) || 'Email must be valid',
      ],
      passwordRules: [
        v => !!v || 'Password is required',
        v => (v && v.length >= 6) || 'Password must be at least 6 characters',
        v =>
          (v && v.length <= 128) || 'Password must be less than 128 characters',
      ],
      confirmPasswordRules: [
        v => !!v || 'Please confirm your password',
        v => v === this.password || 'Passwords do not match',
      ],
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

    async handleSignUp() {
      if (!this.formValid || this.userLoading) return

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
