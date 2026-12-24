<script setup>
import { computed, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useProfilesStore } from './stores/profiles'
import { useToastsStore } from './stores/toasts'
import { startNotifier } from './services/notifier'
import UserAvatar from './components/UserAvatar.vue'
import ToastHost from './components/ToastHost.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { useThemeStore } from './stores/theme'

useThemeStore() // applies the saved theme and follows the device in Auto mode

const authStore = useAuthStore()
const profiles = useProfilesStore()
const toasts = useToastsStore()
const route = useRoute()
const router = useRouter()

// Live alerts run while someone is signed in, on every page.
let stopNotifier = null
watch(
  () => authStore.user?.uid,
  (uid) => {
    stopNotifier?.()
    stopNotifier = uid ? startNotifier(uid, toasts.push) : null
  },
  { immediate: true },
)
onUnmounted(() => stopNotifier?.())

// Name shown in the account menu (your latest profile name first).
const myName = computed(
  () => profiles.profiles[authStore.user?.uid]?.displayName || authStore.user?.displayName || authStore.user?.email || 'You',
)

// Footer credits.
const year = new Date().getFullYear()
const tools = [
  { name: 'Vue.js', url: 'https://vuejs.org' },
  { name: 'Vite', url: 'https://vite.dev' },
  { name: 'Bootstrap', url: 'https://getbootstrap.com' },
  { name: 'Bootstrap Icons', url: 'https://icons.getbootstrap.com' },
  { name: 'Firebase', url: 'https://firebase.google.com' },
  { name: 'Pinia', url: 'https://pinia.vuejs.org' },
  { name: 'Vue Router', url: 'https://router.vuejs.org' },
  { name: 'Claude Code', url: 'https://claude.com/claude-code' },
]

async function signOut() {
  stopNotifier?.()
  stopNotifier = null
  profiles.reset()
  await authStore.signOut()
  // Signed-out visitors can still browse public menus.
  router.push({ name: 'home' })
}
</script>

<template>
  <nav v-if="route.name !== 'login'" class="navbar navbar-expand bg-body-tertiary border-bottom py-1">
    <div class="container">
      <ul class="navbar-nav">
        <li class="nav-item">
          <RouterLink :to="{ name: 'home' }" class="nav-link tap px-2 ps-0" exact-active-class="active fw-semibold" title="Home">
            <i class="bi bi-house"></i><span class="d-none d-sm-inline ms-1">Home</span>
          </RouterLink>
        </li>
      </ul>

      <template v-if="authStore.user">
        <ThemeToggle class="ms-auto" />
        <div class="dropdown">
          <!-- Just the avatar; the menu opens on click. -->
          <button
            class="btn tap tap-avatar justify-content-center p-0 border-0 rounded-circle lh-1"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            :aria-label="`Account menu for ${myName}`"
            :title="myName"
          >
            <UserAvatar :uid="authStore.user.uid" :name="authStore.user.displayName || ''" :size="32" />
          </button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li><h6 class="dropdown-header text-truncate" style="max-width: 14rem">{{ myName }}</h6></li>
            <li>
              <RouterLink :to="{ name: 'my-menus' }" class="dropdown-item"><i class="bi bi-journal-text me-2"></i>My menus</RouterLink>
            </li>
            <li>
              <RouterLink :to="{ name: 'profile' }" class="dropdown-item"><i class="bi bi-person me-2"></i>Profile</RouterLink>
            </li>
            <li><hr class="dropdown-divider" /></li>
            <li><button class="dropdown-item" @click="signOut"><i class="bi bi-box-arrow-right me-2"></i>Sign out</button></li>
          </ul>
        </div>
      </template>

      <!-- Signed out: browsing only. -->
      <template v-else>
        <ThemeToggle class="ms-auto" />
        <ul class="navbar-nav">
          <li class="nav-item">
            <RouterLink :to="{ name: 'login', query: { redirect: route.fullPath } }" class="nav-link tap px-2 pe-0">Sign in</RouterLink>
          </li>
        </ul>
      </template>
    </div>
  </nav>
  <!-- Login page: theme switch in the corner. -->
  <div v-else class="position-absolute top-0 end-0 p-3">
    <ThemeToggle />
  </div>

  <main>
    <!-- Remount pages when someone signs in or out, so they reload with the right access. -->
    <RouterView :key="authStore.user?.uid || 'guest'" />
  </main>

  <footer class="app-footer border-top mt-5">
    <div class="container py-4 small text-body-secondary d-flex flex-wrap gap-2 justify-content-between">
      <span>© {{ year }} Wut Manintu</span>
      <span>
        Built with
        <a v-for="(t, i) in tools" :key="t.name" :href="t.url" target="_blank" rel="noopener" class="link-secondary"
          >{{ t.name }}<template v-if="i < tools.length - 1">, </template></a
        >
      </span>
    </div>
  </footer>

  <ToastHost />
  <ConfirmDialog />
</template>

<style scoped>
/* Finger-sized tap areas (44px). What you see inside them stays the same size. */
.tap {
  display: inline-flex;
  align-items: center;
  min-width: 2.75rem;
  min-height: 2.75rem;
}
/* Keep the 32px avatar lined up with the page's right edge. */
.tap-avatar {
  margin-right: -0.375rem;
}
</style>
