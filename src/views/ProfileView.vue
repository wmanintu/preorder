<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useProfilesStore } from '../stores/profiles'
import { useToastsStore } from '../stores/toasts'
import UserAvatar from '../components/UserAvatar.vue'
import { resizeToSquareDataUrl } from '../utils/image'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { ArrowLeft, Upload } from '@lucide/vue'
import {
  desktopEnabled,
  desktopPermission,
  desktopSupported,
  disableDesktop,
  enableDesktop,
} from '../utils/desktopNotifications'

const authStore = useAuthStore()
const profiles = useProfilesStore()
const toasts = useToastsStore()
const uid = authStore.user.uid

onMounted(() => profiles.watch(uid))
const profile = computed(() => profiles.profiles[uid])
const hasPhoto = computed(() => !!(profile.value?.photoData || profile.value?.photoURL))

// ---------- Picture ----------
const fileInput = ref(null)
const preview = ref(null)
const photoBusy = ref(false)
const photoError = ref('')

async function onFileChosen(event) {
  const file = event.target.files?.[0]
  event.target.value = '' // allow picking the same file again
  if (!file) return
  photoError.value = ''
  try {
    preview.value = await resizeToSquareDataUrl(file)
  } catch (err) {
    photoError.value = err.message
  }
}

async function savePhoto(dataUrl) {
  photoBusy.value = true
  photoError.value = ''
  try {
    await authStore.updatePhoto(dataUrl)
    preview.value = null
    toasts.push({ title: dataUrl ? 'Picture updated' : 'Picture removed', variant: 'success', timeout: 3000, desktop: false })
  } catch (err) {
    photoError.value = err.message
  } finally {
    photoBusy.value = false
  }
}

// ---------- Name ----------
const name = ref(authStore.user.displayName || '')
const nameBusy = ref(false)
const nameError = ref('')

async function saveName() {
  const trimmed = name.value.trim()
  if (!trimmed) return (nameError.value = 'Your name cannot be empty.')
  nameBusy.value = true
  nameError.value = ''
  try {
    await authStore.updateDisplayName(trimmed)
    toasts.push({ title: 'Name updated', variant: 'success', timeout: 3000, desktop: false })
  } catch (err) {
    nameError.value = err.message
  } finally {
    nameBusy.value = false
  }
}

// ---------- Desktop notifications ----------
const notifyOn = ref(desktopEnabled())
const permission = ref(desktopPermission())

async function toggleNotifications() {
  if (notifyOn.value) {
    disableDesktop()
  } else {
    await enableDesktop()
    permission.value = desktopPermission()
  }
  notifyOn.value = desktopEnabled()
}
</script>

<template>
  <div class="page pb-4 sm:pb-6">
    <div class="band mb-8 pt-2 pb-8">
      <Button as-child variant="ghost" size="sm" class="-ml-3">
        <RouterLink :to="{ name: 'home' }"><ArrowLeft />Home</RouterLink>
      </Button>
      <h1 class="display mt-3">Your profile</h1>
    </div>

    <div class="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Picture</CardTitle>
          <CardDescription>Pictures are cropped to a square and shrunk before upload.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-4">
            <UserAvatar :uid="uid" :name="name" :src="preview" :size="80" />
            <div class="flex flex-wrap gap-2">
              <input ref="fileInput" type="file" accept="image/*" class="hidden" aria-label="Choose a picture" @change="onFileChosen" />
              <template v-if="preview">
                <Button :disabled="photoBusy" @click="savePhoto(preview)"><Spinner v-if="photoBusy" />Save picture</Button>
                <Button variant="ghost" :disabled="photoBusy" @click="preview = null">Cancel</Button>
              </template>
              <template v-else>
                <Button variant="outline" @click="fileInput.click()"><Upload />{{ hasPhoto ? 'Change picture' : 'Upload picture' }}</Button>
                <Button
                  v-if="profile?.photoData"
                  variant="ghost"
                  class="text-destructive hover:text-destructive"
                  :disabled="photoBusy"
                  @click="savePhoto(null)"
                >
                  Remove
                </Button>
              </template>
            </div>
          </div>
          <Alert v-if="photoError" variant="destructive"><AlertDescription>{{ photoError }}</AlertDescription></Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Name</CardTitle>
          <CardDescription>What friends see on menus and orders.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col gap-4">
          <form class="flex gap-2" @submit.prevent="saveName">
            <Input v-model="name" maxlength="60" aria-label="Your name" autocomplete="name" />
            <Button type="submit" :disabled="nameBusy || name.trim() === authStore.user.displayName"><Spinner v-if="nameBusy" />Save</Button>
          </form>
          <Alert v-if="nameError" variant="destructive"><AlertDescription>{{ nameError }}</AlertDescription></Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Desktop notifications</CardTitle>
          <CardDescription>
            Get a system notification for new orders, price changes and closing menus while this app is open in a
            background tab.
          </CardDescription>
        </CardHeader>
        <CardContent class="text-sm">
          <p v-if="!desktopSupported" class="text-muted-foreground">This browser doesn't support notifications.</p>
          <p v-else-if="permission === 'denied'" class="text-destructive">
            Notifications are blocked for this site. Allow them in your browser's site settings, then reload.
          </p>
          <div v-else class="flex items-center justify-between gap-4">
            <label class="flex-1 py-2 font-medium" for="notify">Show desktop notifications</label>
            <Switch id="notify" :model-value="notifyOn" @update:model-value="toggleNotifications" />
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
