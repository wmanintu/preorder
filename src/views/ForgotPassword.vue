<template>
  <v-container fluid class="fill-height pa-0">
    <!-- Single Column Layout -->
    <div class="d-flex flex-column" style="min-height: 100vh; width: 100%">
      <!-- Preorder Banner - Top Left -->
      <div class="position-absolute pa-6 flex-shrink-0">
        <PreorderBanner />
      </div>

      <!-- Centered Content -->
      <div class="d-flex align-center justify-center flex-grow-1 pa-6">
        <div class="w-100" style="max-width: 400px">
          <!-- Success State -->
          <div v-if="emailSent" class="text-center">
            <!-- Success Icon -->
            <div class="mb-8">
              <v-icon size="80"> mdi-email-check-outline </v-icon>
            </div>

            <!-- Success Header -->
            <div class="text-h4 font-weight-bold mb-6">Check Your Email</div>

            <!-- Success Message & Instructions -->
            <div class="text-body-1 text-medium-emphasis text-center">
              <div class="mb-1">We've sent you a password reset link</div>
              <div class="text-caption">Link expires in 1 hour</div>
            </div>

            <!-- Action Links -->
            <div class="d-flex flex-column align-center ga-4 mt-8">
              <router-link
                :to="{ name: 'login' }"
                class="text-primary d-flex align-center text-decoration-none"
                style="cursor: pointer"
              >
                <v-icon size="20" class="me-2">mdi-arrow-left</v-icon>
                Back to Login
              </router-link>
            </div>
          </div>

          <!-- Form State -->
          <div v-else>
            <!-- Header -->
            <div class="text-h4 font-weight-bold mb-2">Reset Password</div>
            <div class="text-body-1 text-medium-emphasis mb-8">
              Enter your email address and we'll send you a link to reset your
              password
            </div>

            <!-- Forgot Password Form -->
            <v-form ref="forgotPasswordForm" @submit.prevent="handleSendReset">
              <v-text-field
                v-model="email"
                label="Email Address"
                type="email"
                variant="outlined"
                density="comfortable"
                :disabled="isLoading"
                :error-messages="errors.email"
                required
                class="mb-6"
                @input="clearError('email')"
                placeholder="you@example.com"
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
                {{ isLoading ? 'Sending...' : 'Send Reset Link' }}
              </v-btn>
            </v-form>

            <!-- Help Text -->
            <div class="text-center mt-6">
              <span class="text-body-2 text-medium-emphasis">
                Remember your password?
                <router-link
                  :to="{ name: 'login' }"
                  class="text-primary text-decoration-none ml-1"
                  :class="{ 'text-medium-emphasis': isLoading }"
                  :style="{ pointerEvents: isLoading ? 'none' : 'auto' }"
                >
                  Sign in
                </router-link>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </v-container>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../config/firebase'
import { getActionCodeSettings, logAuthAction } from '../utils/authUrls'
import PreorderBanner from '@/components/PreorderBanner.vue'

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default {
  name: 'ForgotPasswordView',
  components: {
    PreorderBanner,
  },
  setup() {
    const router = useRouter()

    // Form data
    const email = ref('')
    const isLoading = ref(false)
    const emailSent = ref(false)
    const sentToEmail = ref('')
    const errors = ref({
      email: '',
    })

    // Methods
    const clearError = field => {
      if (errors.value[field]) {
        errors.value[field] = ''
      }
    }

    const validateForm = () => {
      let isValid = true

      // Reset errors
      errors.value = { email: '' }

      // Email validation
      if (!email.value.trim()) {
        errors.value.email = 'Email address is required'
        isValid = false
      } else if (!EMAIL_REGEX.test(email.value.trim())) {
        errors.value.email = 'Please enter a valid email address'
        isValid = false
      }

      return isValid
    }

    const handleSendReset = async () => {
      if (!validateForm() || isLoading.value) {
        return
      }

      isLoading.value = true

      try {
        const cleanEmail = email.value.trim().toLowerCase()

        // Get dynamic action code settings
        const actionCodeSettings = getActionCodeSettings('/reset-password')

        await sendPasswordResetEmail(auth, cleanEmail, actionCodeSettings)

        // Show success state
        emailSent.value = true
        sentToEmail.value = cleanEmail

        // Log the action for debugging
        logAuthAction('password-reset', actionCodeSettings.url)
        console.log('✅ Password reset email sent successfully to:', cleanEmail)
      } catch (error) {
        console.error('Password reset error:', error)

        const errorMessages = {
          'auth/user-not-found': 'No account found with this email address',
          'auth/invalid-email': 'Invalid email address format',
          'auth/too-many-requests': 'Too many requests. Please try again later',
          'auth/network-request-failed':
            'Network error. Please check your connection',
        }

        const message =
          errorMessages[error.code] ||
          'Failed to send password reset email. Please try again.'

        // Show error in form instead of toast
        errors.value.email = message
      } finally {
        isLoading.value = false
      }
    }

    const tryAgain = () => {
      emailSent.value = false
      sentToEmail.value = ''
      email.value = ''
      errors.value = { email: '' }
    }

    const backToLogin = () => {
      router.push({ name: 'login' })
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
      isLoading,
      emailSent,
      sentToEmail,
      errors,

      // Methods
      clearError,
      handleSendReset,
      tryAgain,
      backToLogin,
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
