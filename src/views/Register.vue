<template>
  <v-container fluid class="fill-height pa-0">
    <v-row class="fill-height ma-0">
      <!-- Left Column - Register Form -->
      <v-col
        cols="12"
        md="6"
        lg="5"
        xl="4"
        class="d-flex flex-column bg-surface"
        style="min-height: 100vh"
      >
        <!-- Preorder Banner -->
        <div class="pa-6 flex-shrink-0">
          <PreorderBanner />
        </div>

        <!-- Register Form -->
        <div class="d-flex align-center justify-center flex-grow-1 pa-6">
          <div class="w-100" style="max-width: 400px">
            <!-- Welcome Message -->
            <div class="text-h4 font-weight-bold mb-2">Create Account</div>
            <div class="text-body-1 text-medium-emphasis mb-8">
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
                :disabled="isLoading"
                :error-messages="errors.displayName"
                required
                class="mb-4"
                @input="clearError('displayName')"
              />

              <v-text-field
                v-model="email"
                label="Email"
                type="email"
                variant="outlined"
                density="comfortable"
                :disabled="isLoading"
                :error-messages="errors.email"
                required
                class="mb-4"
                @input="clearError('email')"
              />

              <v-text-field
                v-model="password"
                label="Password"
                :type="showPassword ? 'text' : 'password'"
                variant="outlined"
                density="comfortable"
                :disabled="isLoading"
                :error-messages="errors.password"
                required
                :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
                @click:append-inner="togglePasswordVisibility"
                @input="clearError('password')"
                class="mb-4"
              />

              <v-text-field
                v-model="confirmPassword"
                label="Confirm Password"
                :type="showConfirmPassword ? 'text' : 'password'"
                variant="outlined"
                density="comfortable"
                :disabled="isLoading"
                :error-messages="errors.confirmPassword"
                required
                :append-inner-icon="
                  showConfirmPassword ? 'mdi-eye' : 'mdi-eye-off'
                "
                @click:append-inner="toggleConfirmPasswordVisibility"
                @input="clearError('confirmPassword')"
                class="mb-4"
              />

              <v-btn
                type="submit"
                color="primary"
                :loading="isLoading"
                :disabled="isLoading"
                block
                size="large"
                class="font-weight-medium mb-6"
              >
                {{ isLoading ? 'Creating Account...' : 'Sign Up' }}
              </v-btn>
            </v-form>

            <!-- Sign In Link -->
            <div class="text-center">
              <span class="text-body-2 text-medium-emphasis">
                Already have an account?
                <router-link
                  :to="{ name: 'login' }"
                  class="text-primary text-decoration-none ml-1"
                  :class="{ 'text-medium-emphasis': isLoading }"
                  :style="{ pointerEvents: isLoading ? 'none' : 'auto' }"
                >
                  Sign in here
                </router-link>
              </span>
            </div>
          </div>
        </div>
      </v-col>

      <!-- Right Column - Future Content -->
      <v-col
        cols="12"
        md="6"
        lg="7"
        xl="8"
        class="d-none d-md-flex align-center justify-center"
        style="
          min-height: 100vh;
          background: linear-gradient(
            135deg,
            rgba(var(--v-theme-primary), 0.05) 0%,
            rgba(var(--v-theme-secondary), 0.05) 100%
          );
        "
      >
        <!-- Empty space for future content -->
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { useToast } from 'vue-toastification'
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { auth } from '../config/firebase'
import userApi from '../api/user.js'
import PreorderBanner from '@/components/PreorderBanner.vue'

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default {
  name: 'RegisterView',
  components: {
    PreorderBanner,
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    const toast = useToast()

    // Form data
    const displayName = ref('')
    const email = ref('')
    const password = ref('')
    const confirmPassword = ref('')
    const showPassword = ref(false)
    const showConfirmPassword = ref(false)
    const errors = ref({
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
    })

    // Computed properties
    const isLoading = computed(() => store.getters['Users/getLoading'])

    // Methods
    const togglePasswordVisibility = () => {
      showPassword.value = !showPassword.value
    }

    const toggleConfirmPasswordVisibility = () => {
      showConfirmPassword.value = !showConfirmPassword.value
    }

    const clearError = field => {
      if (errors.value[field]) {
        errors.value[field] = ''
      }
    }

    const validateForm = () => {
      let isValid = true

      // Reset errors
      errors.value = {
        displayName: '',
        email: '',
        password: '',
        confirmPassword: '',
      }

      // Display name validation
      if (!displayName.value.trim()) {
        errors.value.displayName = 'Display name is required'
        isValid = false
      } else if (displayName.value.trim().length < 2) {
        errors.value.displayName = 'Display name must be at least 2 characters'
        isValid = false
      } else if (displayName.value.trim().length > 50) {
        errors.value.displayName =
          'Display name must be less than 50 characters'
        isValid = false
      }

      // Email validation
      if (!email.value.trim()) {
        errors.value.email = 'Email is required'
        isValid = false
      } else if (!EMAIL_REGEX.test(email.value.trim())) {
        errors.value.email = 'Please enter a valid email address'
        isValid = false
      }

      // Password validation
      if (!password.value) {
        errors.value.password = 'Password is required'
        isValid = false
      } else if (password.value.length < 6) {
        errors.value.password = 'Password must be at least 6 characters'
        isValid = false
      } else if (password.value.length > 128) {
        errors.value.password = 'Password must be less than 128 characters'
        isValid = false
      }

      // Confirm password validation
      if (!confirmPassword.value) {
        errors.value.confirmPassword = 'Please confirm your password'
        isValid = false
      } else if (confirmPassword.value !== password.value) {
        errors.value.confirmPassword = 'Passwords do not match'
        isValid = false
      }

      return isValid
    }

    const handleAuthError = error => {
      console.error('Registration error:', error)

      const errorMessages = {
        'auth/email-already-in-use':
          'An account with this email already exists',
        'auth/invalid-email': 'Invalid email address format',
        'auth/operation-not-allowed': 'Email/password accounts are not enabled',
        'auth/weak-password':
          'Password is too weak. Please choose a stronger password',
        'auth/network-request-failed':
          'Network error. Please check your connection',
      }

      const message =
        errorMessages[error.code] || 'Registration failed. Please try again.'
      toast.error(message)
    }

    const createUserDocument = async user => {
      try {
        const userData = {
          uid: user.uid,
          email: user.email,
          displayName: displayName.value.trim(),
          created_date: new Date().toISOString(),
          updated_date: new Date().toISOString(),
          last_login: new Date().toISOString(),
        }

        console.log('Creating user document:', userData)

        const result = await userApi.createUser(user.uid, userData)
        if (result?.success) {
          console.log('✅ User document created successfully')
        }
      } catch (error) {
        console.warn('Failed to create user document:', error)
        // Don't throw - this shouldn't break the registration flow
      }
    }

    const handleSignUp = async () => {
      if (!validateForm() || isLoading.value) {
        return
      }

      store.dispatch('Users/setLoading', true)

      try {
        const cleanEmail = email.value.trim().toLowerCase()
        const cleanDisplayName = displayName.value.trim()

        // Create user account
        const { user } = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password.value
        )

        console.log('✅ Registration successful:', user.uid)

        // Update user profile with display name
        try {
          await updateProfile(user, { displayName: cleanDisplayName })
          console.log('User profile updated with display name')
        } catch (profileError) {
          console.warn('Failed to update user profile:', profileError)
        }

        // Create user document in Firestore
        await createUserDocument(user)

        toast.success('Account created successfully! Welcome to PreOrder!')

        // Navigate to menu list after successful registration
        setTimeout(() => {
          router.replace({ name: 'menu-list' })
        }, 500)
      } catch (error) {
        handleAuthError(error)
      } finally {
        store.dispatch('Users/setLoading', false)
      }
    }

    // Lifecycle
    onMounted(() => {
      // Redirect if already authenticated
      if (auth.currentUser) {
        console.log('User already authenticated, redirecting to menu-list')
        router.replace({ name: 'menu-list' })
      }
    })

    return {
      // Form data
      displayName,
      email,
      password,
      confirmPassword,
      showPassword,
      showConfirmPassword,
      errors,

      // Computed
      isLoading,

      // Methods
      togglePasswordVisibility,
      toggleConfirmPasswordVisibility,
      clearError,
      handleSignUp,
    }
  },
}
</script>

<style scoped>
/* Responsive padding adjustments for mobile */
@media (max-width: 959px) {
  .pa-6 {
    padding: 24px !important;
  }
}
</style>
