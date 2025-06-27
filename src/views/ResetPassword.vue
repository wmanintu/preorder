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
          <div v-if="passwordResetSuccess" class="text-center">
            <!-- Success Header with Icon -->
            <div
              class="text-h4 font-weight-bold mb-6 d-flex align-center justify-center"
            >
              <v-icon size="32" class="me-3">mdi-check-circle-outline</v-icon>
              Password Updated
            </div>

            <!-- Success Message & Instructions -->
            <div class="text-body-1 text-medium-emphasis text-center">
              <div class="mb-1">
                Your password has been successfully updated
              </div>
              <div class="text-caption">
                You can now sign in with your new password
              </div>
            </div>

            <!-- Return to Login Link -->
            <div class="text-center mt-8">
              <router-link
                :to="{ name: 'login' }"
                class="text-primary d-flex align-center justify-center text-decoration-none"
              >
                <v-icon size="20" class="me-2">mdi-arrow-left</v-icon>
                Return to Login
              </router-link>
            </div>
          </div>

          <!-- Error State -->
          <div v-else-if="resetError" class="text-center">
            <!-- Error Header with Icon -->
            <div
              class="text-h4 font-weight-bold mb-6 d-flex align-center justify-center"
            >
              <v-icon size="32" class="me-3">mdi-alert-circle-outline</v-icon>
              Reset Failed
            </div>

            <!-- Error Message -->
            <div class="text-body-1 text-medium-emphasis text-center">
              {{ resetError }}
            </div>

            <!-- Return to Login Link -->
            <div class="text-center mt-8">
              <router-link
                :to="{ name: 'login' }"
                class="text-primary d-flex align-center justify-center text-decoration-none"
              >
                <v-icon size="20" class="me-2">mdi-arrow-left</v-icon>
                Return to Login
              </router-link>
            </div>
          </div>

          <!-- Form State -->
          <div v-else>
            <!-- Header -->
            <div class="text-h4 font-weight-bold mb-2">Set New Password</div>
            <div class="text-body-1 text-medium-emphasis mb-8">
              Enter your new password below
            </div>

            <!-- Reset Password Form -->
            <v-form
              ref="resetPasswordForm"
              @submit.prevent="handlePasswordReset"
            >
              <v-text-field
                v-model="newPassword"
                label="New Password"
                :type="showNewPassword ? 'text' : 'password'"
                variant="outlined"
                density="comfortable"
                :disabled="isLoading"
                :error-messages="errors.newPassword"
                required
                :append-inner-icon="showNewPassword ? 'mdi-eye' : 'mdi-eye-off'"
                @click:append-inner="toggleNewPasswordVisibility"
                @input="clearError('newPassword')"
                class="mb-4"
                placeholder="Enter your new password"
              />

              <v-text-field
                v-model="confirmPassword"
                label="Confirm New Password"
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
                class="mb-6"
                placeholder="Confirm your new password"
              />

              <v-btn
                type="submit"
                color="primary"
                :loading="isLoading"
                block
                size="large"
                class="font-weight-medium mb-5"
              >
                {{ isLoading ? 'Updating Password...' : 'Update Password' }}
              </v-btn>
            </v-form>

            <!-- Back to Login Link -->
            <div class="text-center mt-6">
              <span class="text-body-2 text-medium-emphasis">
                Having trouble?
                <router-link
                  :to="{ name: 'login' }"
                  class="text-primary text-decoration-none ml-1"
                  :class="{ 'text-medium-emphasis': isLoading }"
                  :style="{ pointerEvents: isLoading ? 'none' : 'auto' }"
                >
                  Go back to login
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
import { useRouter, useRoute } from 'vue-router'
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth'
import { auth } from '../config/firebase'
import { logAuthAction } from '../utils/authUrls'
import PreorderBanner from '@/components/PreorderBanner.vue'

export default {
  name: 'ResetPasswordView',
  components: {
    PreorderBanner,
  },
  setup() {
    const router = useRouter()
    const route = useRoute()

    // Form data
    const newPassword = ref('')
    const confirmPassword = ref('')
    const showNewPassword = ref(false)
    const showConfirmPassword = ref(false)
    const isLoading = ref(false)
    const passwordResetSuccess = ref(false)
    const resetError = ref('')
    const actionCode = ref('')
    const errors = ref({
      newPassword: '',
      confirmPassword: '',
    })

    // Methods
    const toggleNewPasswordVisibility = () => {
      showNewPassword.value = !showNewPassword.value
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
      errors.value = { newPassword: '', confirmPassword: '' }

      // New password validation
      if (!newPassword.value.trim()) {
        errors.value.newPassword = 'New password is required'
        isValid = false
      } else if (newPassword.value.length < 6) {
        errors.value.newPassword = 'Password must be at least 6 characters'
        isValid = false
      } else if (newPassword.value.length > 128) {
        errors.value.newPassword = 'Password must be less than 128 characters'
        isValid = false
      }

      // Confirm password validation
      if (!confirmPassword.value.trim()) {
        errors.value.confirmPassword = 'Please confirm your new password'
        isValid = false
      } else if (confirmPassword.value !== newPassword.value) {
        errors.value.confirmPassword = 'Passwords do not match'
        isValid = false
      }

      return isValid
    }

    const verifyResetCode = async () => {
      try {
        // Verify the password reset code is valid
        await verifyPasswordResetCode(auth, actionCode.value)
        console.log('✅ Password reset code is valid')
      } catch (error) {
        console.error('Invalid or expired reset code:', error)

        const errorMessages = {
          'auth/expired-action-code':
            'This password reset link has expired. Please request a new one.',
          'auth/invalid-action-code':
            'This password reset link is invalid. Please request a new one.',
          'auth/user-disabled': 'This account has been disabled.',
          'auth/user-not-found':
            'No account found. The user may have been deleted.',
        }

        const message =
          errorMessages[error.code] ||
          'This password reset link is invalid or has expired. Please request a new one.'

        resetError.value = message
        throw error
      }
    }

    const handlePasswordReset = async () => {
      if (!validateForm() || isLoading.value) {
        return
      }

      isLoading.value = true

      try {
        // Confirm the password reset with the new password
        await confirmPasswordReset(auth, actionCode.value, newPassword.value)

        passwordResetSuccess.value = true

        console.log('✅ Password reset successful')
      } catch (error) {
        console.error('Password reset error:', error)

        const errorMessages = {
          'auth/expired-action-code':
            'This password reset link has expired. Please request a new one.',
          'auth/invalid-action-code':
            'This password reset link is invalid. Please request a new one.',
          'auth/user-disabled': 'This account has been disabled.',
          'auth/user-not-found':
            'No account found. The user may have been deleted.',
          'auth/weak-password':
            'Password is too weak. Please choose a stronger password.',
        }

        const message =
          errorMessages[error.code] ||
          'Failed to reset password. Please try again or request a new reset link.'

        resetError.value = message
      } finally {
        isLoading.value = false
      }
    }

    // Lifecycle
    onMounted(async () => {
      // Redirect if already authenticated
      if (auth.currentUser) {
        console.log('User already authenticated, redirecting to menu-list')
        router.replace({ name: 'menu-list' })
        return
      }

      // Get the action code from URL parameters (oobCode for Firebase Auth links)
      actionCode.value = route.query.oobCode

      if (!actionCode.value) {
        resetError.value =
          'Invalid password reset link. Please request a new one.'
        console.error('No action code found in URL')
        logAuthAction('password-reset-error', 'No action code in URL')
        return
      }

      // Log the reset attempt for debugging
      logAuthAction('password-reset-verify', window.location.href)

      // Verify the reset code is valid
      try {
        await verifyResetCode()
      } catch (error) {
        // Error already handled in verifyResetCode
      }
    })

    return {
      // Form data
      newPassword,
      confirmPassword,
      showNewPassword,
      showConfirmPassword,
      isLoading,
      passwordResetSuccess,
      resetError,
      errors,

      // Methods
      toggleNewPasswordVisibility,
      toggleConfirmPasswordVisibility,
      clearError,
      handlePasswordReset,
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
