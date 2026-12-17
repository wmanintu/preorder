<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const mode = ref('signin') // 'signin' | 'signup'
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
  if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'Wrong email or password.'
  if (code.includes('user-not-found')) return 'No account with that email.'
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

function submit() {
  if (mode.value === 'signup') {
    run(() => authStore.signUpWithEmail(displayName.value.trim(), email.value.trim(), password.value))
  } else {
    run(() => authStore.signInWithEmail(email.value.trim(), password.value))
  }
}
</script>

<template>
  <div class="container py-5" style="max-width: 420px">
    <h1 class="h3 mb-4">{{ mode === 'signup' ? 'Create an account' : 'Sign in' }}</h1>

    <div>
      <div>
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
            <label class="form-label" for="password">Password</label>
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
          <a v-if="mode === 'signin'" href="#" @click.prevent="mode = 'signup'">New here? Create an account</a>
          <a v-else href="#" @click.prevent="mode = 'signin'">Already have an account? Sign in</a>
        </div>
      </div>
      <div class="text-center mt-4 pt-3 border-top small">
        <RouterLink to="/" class="link-secondary"><i class="bi bi-arrow-left me-1"></i>Just browsing? See open menus</RouterLink>
      </div>
    </div>
  </div>
</template>
