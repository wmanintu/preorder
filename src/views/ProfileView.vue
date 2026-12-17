<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useProfilesStore } from '../stores/profiles'
import { useToastsStore } from '../stores/toasts'
import UserAvatar from '../components/UserAvatar.vue'
import { resizeToSquareDataUrl } from '../utils/image'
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
  <div class="container py-4" style="max-width: 640px">
    <RouterLink :to="{ name: 'home' }" class="small text-decoration-none"><i class="bi bi-arrow-left"></i> Home</RouterLink>
    <h1 class="h3 my-3">Your profile</h1>

    <section class="mb-5">
      <h2 class="section-head mb-3">Picture</h2>
      <div>
        <div class="d-flex align-items-center gap-3 flex-wrap">
          <UserAvatar :uid="uid" :name="name" :src="preview" :size="96" />
          <div class="d-flex flex-wrap gap-2">
            <input ref="fileInput" type="file" accept="image/*" class="d-none" @change="onFileChosen" />
            <template v-if="preview">
              <button class="btn btn-primary" :disabled="photoBusy" @click="savePhoto(preview)">
                <span v-if="photoBusy" class="spinner-border spinner-border-sm me-2"></span>Save picture
              </button>
              <button class="btn btn-link link-secondary text-decoration-none" :disabled="photoBusy" @click="preview = null">Cancel</button>
            </template>
            <template v-else>
              <button class="btn btn-primary" @click="fileInput.click()">
                <i class="bi bi-upload me-1"></i>{{ hasPhoto ? 'Change picture' : 'Upload picture' }}
              </button>
              <button v-if="profile?.photoData" class="btn btn-link link-danger text-decoration-none" :disabled="photoBusy" @click="savePhoto(null)">
                Remove
              </button>
            </template>
          </div>
        </div>
        <p class="small text-body-secondary mt-2 mb-0">Pictures are cropped to a square and shrunk before upload.</p>
        <div v-if="photoError" class="alert alert-danger py-2 small mt-2 mb-0">{{ photoError }}</div>
      </div>
    </section>

    <section class="mb-5">
      <h2 class="section-head mb-3">Name</h2>
      <div>
        <form class="d-flex gap-2" @submit.prevent="saveName">
          <input v-model="name" class="form-control" maxlength="60" aria-label="Your name" />
          <button class="btn btn-primary" :disabled="nameBusy || name.trim() === authStore.user.displayName">Save</button>
        </form>
        <div v-if="nameError" class="alert alert-danger py-2 small mt-2 mb-0">{{ nameError }}</div>
      </div>
    </section>

    <section>
      <h2 class="section-head mb-3">Desktop notifications</h2>
      <div>
        <p class="small text-body-secondary">
          Get a system notification for new orders, price changes and closing menus while this app is open in a
          background tab.
        </p>
        <div v-if="!desktopSupported" class="small text-body-secondary">This browser doesn't support notifications.</div>
        <div v-else-if="permission === 'denied'" class="small text-danger">
          Notifications are blocked for this site. Allow them in your browser's site settings, then reload.
        </div>
        <div v-else class="form-check form-switch">
          <input id="notify" class="form-check-input" type="checkbox" role="switch" :checked="notifyOn" @change="toggleNotifications" />
          <label class="form-check-label" for="notify">Show desktop notifications</label>
        </div>
      </div>
    </section>
  </div>
</template>
