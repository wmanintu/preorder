<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const mode = ref('signin') // 'signin' | 'signup' | 'reset'
const resetSent = ref(false)
const displayName = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

function goNext() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
  router.replace(redirect.startsWith('/') ? redirect : '/')
}

function friendlyError(err) {
  const code = err?.code || ''
  // Same answer whether or not the email has an account, so nobody can find out who's signed up.
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Wrong email or password.'
  if (code.includes('invalid-email') || code.includes('missing-email')) return 'Enter a valid email address.'
  if (code.includes('too-many-requests')) return 'Too many tries. Wait a few minutes, then try again.'
  if (code.includes('email-already-in-use')) return 'That email already has an account. Sign in instead.'
  if (code.includes('weak-password')) return 'Password must be at least 6 characters.'
  if (code.includes('popup-closed')) return ''
  return err?.message || 'Something went wrong.'
}

async function run(action) {
  error.value = ''
  busy.value = true
  try {
    await action()
    goNext()
  } catch (err) {
    error.value = friendlyError(err)
  } finally {
    busy.value = false
  }
}

function setMode(next) {
  mode.value = next
  error.value = ''
  resetSent.value = false
}

// Forgot password: always shows the same "check your email" message (unless the email is
// malformed or there were too many tries), so it never reveals whether an account exists.
async function sendReset() {
  error.value = ''
  busy.value = true
  try {
    await authStore.sendPasswordReset(email.value.trim())
    resetSent.value = true
  } catch (err) {
    const code = err?.code || ''
    if (code.includes('user-not-found')) resetSent.value = true
    else error.value = friendlyError(err)
  } finally {
    busy.value = false
  }
}

function submit() {
  if (mode.value === 'reset') {
    sendReset()
  } else if (mode.value === 'signup') {
    run(() => authStore.signUpWithEmail(displayName.value.trim(), email.value.trim(), password.value))
  } else {
    run(() => authStore.signInWithEmail(email.value.trim(), password.value))
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 420px">
    <h1 class="h3 mb-4">{{ mode === 'signup' ? 'Create an account' : mode === 'reset' ? 'Reset your password' : 'Sign in' }}</h1>

    <div>
      <!-- Forgot password -->
      <div v-if="mode === 'reset'">
        <template v-if="resetSent">
          <div class="alert alert-success small">
            If there's an account for <strong>{{ email.trim() }}</strong>, we've sent it a link to choose a new password.
            Check your inbox (and spam folder).
          </div>
          <button type="button" class="btn btn-primary w-100" @click="setMode('signin')">Back to sign in</button>
          <div class="text-center mt-3 small">
            <a href="#" @click.prevent="resetSent = false">Didn't get it? Send again</a>
          </div>
        </template>
        <form v-else @submit.prevent="submit">
          <p class="small text-body-secondary">Enter the email you sign in with. We'll send you a link to choose a new password.</p>
          <div class="mb-3">
            <label class="form-label" for="reset-email">Email</label>
            <input id="reset-email" v-model="email" type="email" class="form-control" required autocomplete="email" />
          </div>
          <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>
          <button type="submit" class="btn btn-primary w-100" :disabled="busy">
            <span v-if="busy" class="spinner-border spinner-border-sm me-2"></span>Send reset link
          </button>
          <div class="text-center mt-3 small">
            <a href="#" @click.prevent="setMode('signin')">Back to sign in</a>
          </div>
        </form>
      </div>

      <div v-else>
        <button class="btn btn-secondary w-100 mb-3" :disabled="busy" @click="run(authStore.signInWithGoogle)">
          <i class="bi bi-google me-2"></i>Continue with Google
        </button>

        <div class="text-center text-body-secondary small my-3">or use email</div>

        <form @submit.prevent="submit">
          <div v-if="mode === 'signup'" class="mb-3">
            <label class="form-label" for="name">Your name</label>
            <input id="name" v-model="displayName" class="form-control" required autocomplete="name" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="email">Email</label>
            <input id="email" v-model="email" type="email" class="form-control" required autocomplete="email" />
          </div>
          <div class="mb-3">
            <div class="d-flex align-items-baseline">
              <label class="form-label me-auto" for="password">Password</label>
              <a v-if="mode === 'signin'" href="#" class="small" @click.prevent="setMode('reset')">Forgot password?</a>
            </div>
            <input
              id="password"
              v-model="password"
              type="password"
              class="form-control"
              required
              minlength="6"
              :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
            />
          </div>

          <div v-if="error" class="alert alert-danger py-2 small">{{ error }}</div>

          <button type="submit" class="btn btn-primary w-100" :disabled="busy">
            <span v-if="busy" class="spinner-border spinner-border-sm me-2"></span>
            {{ mode === 'signup' ? 'Create account' : 'Sign in' }}
          </button>
        </form>

        <div class="text-center mt-3 small">
          <a v-if="mode === 'signin'" href="#" @click.prevent="setMode('signup')">New here? Create an account</a>
          <a v-else href="#" @click.prevent="setMode('signin')">Already have an account? Sign in</a>
        </div>
      </div>
      <div class="text-center mt-4 pt-3 border-top small">
        <RouterLink to="/" class="link-secondary"><i class="bi bi-arrow-left me-1"></i>Just browsing? See open menus</RouterLink>
      </div>
    </div>
  </div>
</template>
