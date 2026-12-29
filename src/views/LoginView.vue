<script setup>
import PixelWordmark from '../components/PixelWordmark.vue'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import GoogleIcon from '../components/GoogleIcon.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { ArrowLeft } from '@lucide/vue'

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
  <div class="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-20 pb-16 sm:pt-24">
    <PixelWordmark class="text-band-foreground" />
    <Card class="shadow-hard">
      <CardContent class="flex flex-col gap-5">
        <h1 class="text-3xl font-medium tracking-[-0.04em]">{{ mode === 'signup' ? 'Create an account' : mode === 'reset' ? 'Reset your password' : 'Sign in' }}</h1>

        <!-- Forgot password -->
        <template v-if="mode === 'reset'">
          <template v-if="resetSent">
            <Alert variant="success" role="status">
              <AlertDescription>
                If there's an account for <strong>{{ email.trim() }}</strong>, we've sent it a link to choose a new password.
                Check your inbox (and spam folder).
              </AlertDescription>
            </Alert>
            <Button type="button" @click="setMode('signin')">Back to sign in</Button>
            <Button type="button" variant="link" @click="resetSent = false">Didn't get it? Send again</Button>
          </template>
          <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
            <p class="text-sm text-muted-foreground">Enter the email you sign in with. We'll send you a link to choose a new password.</p>
            <div class="grid gap-2">
              <Label for="reset-email">Email</Label>
              <Input id="reset-email" v-model="email" type="email" required autocomplete="email" />
            </div>
            <Alert v-if="error" variant="destructive"><AlertDescription>{{ error }}</AlertDescription></Alert>
            <Button type="submit" :disabled="busy"><Spinner v-if="busy" />Send reset link</Button>
            <Button type="button" variant="link" @click="setMode('signin')">Back to sign in</Button>
          </form>
        </template>

        <template v-else>
          <Button variant="outline" :disabled="busy" @click="run(authStore.signInWithGoogle)"><GoogleIcon />Continue with Google</Button>

          <div class="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or use email
          </div>

          <form class="flex flex-col gap-4" @submit.prevent="submit">
            <div v-if="mode === 'signup'" class="grid gap-2">
              <Label for="name">Your name</Label>
              <Input id="name" v-model="displayName" required autocomplete="name" />
            </div>
            <div class="grid gap-2">
              <Label for="email">Email</Label>
              <Input id="email" v-model="email" type="email" required autocomplete="email" />
            </div>
            <div class="grid gap-2">
              <Label for="password">Password</Label>
              <Input
                id="password"
                v-model="password"
                type="password"
                required
                minlength="6"
                :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
              />
              <!-- After the box, so Tab goes from the email straight to the password. -->
              <Button v-if="mode === 'signin'" type="button" variant="link" class="-my-1 justify-self-end px-0" @click="setMode('reset')">
                Forgot password?
              </Button>
            </div>

            <Alert v-if="error" variant="destructive"><AlertDescription>{{ error }}</AlertDescription></Alert>

            <Button type="submit" :disabled="busy"><Spinner v-if="busy" />{{ mode === 'signup' ? 'Create account' : 'Sign in' }}</Button>
          </form>

          <Button v-if="mode === 'signin'" type="button" variant="link" @click="setMode('signup')">New here? Create an account</Button>
          <Button v-else type="button" variant="link" @click="setMode('signin')">Already have an account? Sign in</Button>
        </template>
      </CardContent>
    </Card>
    <Button as-child variant="ghost" class="mt-3 self-center text-band-foreground">
      <RouterLink to="/"><ArrowLeft />Just browsing? See open menus</RouterLink>
    </Button>
  </div>
</template>
