<template>
  <v-container fluid class="fill-height pa-0">
    <v-row class="fill-height ma-0">
      <!-- Left Column - Login Form -->
      <v-col
        cols="12"
        md="6"
        lg="5"
        xl="4"
        class="d-flex flex-column"
        style="min-height: 100vh"
      >
        <!-- Preorder Banner -->
        <div class="position-absolute">
          <PreorderBanner />
        </div>

        <!-- Login Form -->
        <div class="d-flex align-center justify-center flex-grow-1 pa-6">
          <div class="w-100" style="max-width: 400px">
            <!-- Welcome Message -->
            <div class="text-h4 font-weight-bold mb-2">Welcome Back</div>
            <div class="text-body-1 text-medium-emphasis mb-8">
              Sign in to your account
            </div>

            <!-- Login Form -->
            <v-form ref="loginForm" @submit.prevent="handleSignIn">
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
                placeholder="you@example.com"
              />

              <!-- Password Field with Forgot Password Link -->
              <div class="mb-4">
                <div class="d-flex justify-space-between align-center mb-2">
                  <label class="text-body-2 text-medium-emphasis"
                    >Password</label
                  >
                  <router-link
                    :to="{ name: 'forgot-password' }"
                    class="text-primary text-decoration-none text-caption"
                    :class="{ 'text-medium-emphasis': isLoading }"
                    :style="{ pointerEvents: isLoading ? 'none' : 'auto' }"
                  >
                    Forgot Password?
                  </router-link>
                </div>
                <v-text-field
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  variant="outlined"
                  density="comfortable"
                  :disabled="isLoading"
                  :error-messages="errors.password"
                  required
                  :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
                  @click:append-inner="togglePasswordVisibility"
                  @input="clearError('password')"
                  hide-details="auto"
                  placeholder="••••••••"
                />
              </div>

              <v-btn
                type="submit"
                color="primary"
                :loading="isLoading"
                :disabled="isLoading"
                block
                size="large"
                class="font-weight-medium mb-6"
              >
                {{ isLoading ? 'Signing in...' : 'Sign In' }}
              </v-btn>
            </v-form>

            <!-- Sign Up Link -->
            <div class="text-center">
              <span class="text-body-2 text-medium-emphasis">
                Don't have an account?
                <router-link
                  :to="{ name: 'register' }"
                  class="text-primary text-decoration-none ml-1"
                  :class="{ 'text-medium-emphasis': isLoading }"
                  :style="{ pointerEvents: isLoading ? 'none' : 'auto' }"
                >
                  Sign up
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
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../config/firebase'
import userApi from '../api/user.js'
import PreorderBanner from '@/components/PreorderBanner.vue'

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default {
  name: 'LoginView',
  components: {
    PreorderBanner,
  },
  setup() {
    const router = useRouter()
    const store = useStore()
    const toast = useToast()

    // Form data
    const email = ref('')
    const password = ref('')
    const showPassword = ref(false)
    const errors = ref({
      email: '',
      password: '',
    })

    // Computed properties
    const isLoading = computed(() => store.getters['Users/getLoading'])

    // Methods
    const togglePasswordVisibility = () => {
      showPassword.value = !showPassword.value
    }

    const clearError = field => {
      if (errors.value[field]) {
        errors.value[field] = ''
      }
    }

    const validateForm = () => {
      let isValid = true

      // Reset errors
      errors.value = { email: '', password: '' }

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
      }

      return isValid
    }

    const handleAuthError = error => {
      console.error('Authentication error:', error)

      const errorMessages = {
        'auth/user-not-found': 'No account found with this email address',
        'auth/invalid-credential': 'Invalid email or password',
        'auth/invalid-login-credentials': 'Invalid email or password',
        'auth/wrong-password': 'Incorrect password',
        'auth/invalid-email': 'Invalid email address format',
        'auth/user-disabled': 'This account has been disabled',
        'auth/too-many-requests':
          'Too many failed attempts. Please try again later',
        'auth/network-request-failed':
          'Network error. Please check your connection',
      }

      const message =
        errorMessages[error.code] || 'Login failed. Please try again.'
      toast.error(message)
    }

    const updateLastLogin = async user => {
      try {
        const result = await userApi.updateLastLogin(user.uid)
        if (result?.success) {
          console.log('Last login updated successfully')
        }
      } catch (error) {
        console.warn('Failed to update last login:', error)
        // Don't throw - this shouldn't break the login flow
      }
    }

    const handleSignIn = async () => {
      if (!validateForm() || isLoading.value) {
        return
      }

      store.dispatch('Users/setLoading', true)

      try {
        const cleanEmail = email.value.trim().toLowerCase()

        const { user } = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password.value
        )

        console.log('✅ Login successful:', user.uid)

        // Update last login time
        await updateLastLogin(user)

        // Navigate to menu list after successful login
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
      email,
      password,
      showPassword,
      errors,

      // Computed
      isLoading,

      // Methods
      togglePasswordVisibility,
      clearError,
      handleSignIn,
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
