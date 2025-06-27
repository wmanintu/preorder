<template>
  <!-- Blocking Dialog that prevents interaction -->
  <v-dialog
    v-model="showUpdatePrompt"
    persistent
    no-click-animation
    max-width="400"
    class="elevation-24"
    style="z-index: 10000"
  >
    <v-card class="mx-auto">
      <v-card-title class="d-flex align-center">
        <v-icon class="mr-2">mdi-update</v-icon>
        <span>Update Required</span>
      </v-card-title>

      <v-card-text class="pa-6">
        <p class="mb-4 text-body-1">
          A new version is available and must be installed to continue.
        </p>
        <p class="text-caption text-medium-emphasis mb-0">
          This will refresh the app with the latest changes.
        </p>
      </v-card-text>

      <v-card-actions class="pa-6 pt-0">
        <v-btn
          @click="updateApp"
          :loading="updating"
          :disabled="updating"
          variant="elevated"
          size="large"
          class="text-none font-weight-medium"
          block
        >
          Update Now
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Blocking Overlay -->
  <v-overlay
    v-model="showUpdatePrompt"
    persistent
    opacity="0.85"
    class="d-flex align-center justify-center"
    style="z-index: 9999"
  >
    <div v-if="updating" class="text-center">
      <v-progress-circular
        indeterminate
        color="white"
        size="56"
        width="4"
        class="mb-4"
      />
      <p class="text-white text-h6 font-weight-medium mb-0">Updating...</p>
      <p class="text-white text-body-2 opacity-75 mt-2">Please wait a moment</p>
    </div>
  </v-overlay>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import {
  registerPWA,
  updateApp as updatePWAApp,
  cleanup,
} from '../utils/pwa.js'

const showUpdatePrompt = ref(false)
const updating = ref(false)

const updateApp = async () => {
  updating.value = true
  try {
    await updatePWAApp()
  } catch (error) {
    // Fallback: force reload with cache busting
    window.location.replace(window.location.pathname + '?cb=' + Date.now())
  }
}

let cleanupFunction = null

onMounted(() => {
  registerPWA(() => {
    showUpdatePrompt.value = true
    // Prevent browser back navigation during update
    window.history.pushState(null, '', window.location.pathname)
    const preventBack = () => {
      if (showUpdatePrompt.value) {
        window.history.pushState(null, '', window.location.pathname)
      }
    }
    window.addEventListener('popstate', preventBack)
    cleanupFunction = () => {
      window.removeEventListener('popstate', preventBack)
    }
  })
})

onUnmounted(() => {
  cleanup()
  if (cleanupFunction) cleanupFunction()
})
</script>
