<script setup>
import { computed, onUnmounted, watch } from 'vue'
import { isNavigationFailure, NavigationFailureType, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useProfilesStore } from './stores/profiles'
import { useToastsStore } from './stores/toasts'
import { startNotifier } from './services/notifier'
import UserAvatar from './components/UserAvatar.vue'
import ToastHost from './components/ToastHost.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { useThemeStore } from './stores/theme'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ClipboardList, LogOut, User } from '@lucide/vue'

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

// Signed-in-only pages can't draw without a user. Signing out in another tab signs this one out
// too, so hide such a page at once and go Home.
const pageAllowed = computed(() => !!authStore.user || !route.meta.requiresAuth)
watch(pageAllowed, (allowed) => {
  if (!allowed) router.replace({ name: 'home' })
})

// Name shown in the account menu (your latest profile name first).
const myName = computed(
  () => profiles.profiles[authStore.user?.uid]?.displayName || authStore.user?.displayName || authStore.user?.email || 'You',
)

// Footer credits.
const year = new Date().getFullYear()
const tools = [
  { name: 'Vue.js', url: 'https://vuejs.org' },
  { name: 'Vite', url: 'https://vite.dev' },
  { name: 'Tailwind CSS', url: 'https://tailwindcss.com' },
  { name: 'shadcn-vue', url: 'https://www.shadcn-vue.com' },
  { name: 'Reka UI', url: 'https://reka-ui.com' },
  { name: 'Lucide', url: 'https://lucide.dev' },
  { name: 'Firebase', url: 'https://firebase.google.com' },
  { name: 'Pinia', url: 'https://pinia.vuejs.org' },
  { name: 'Vue Router', url: 'https://router.vuejs.org' },
  { name: 'Claude Code', url: 'https://claude.com/claude-code' },
]

async function signOut() {
  // Go Home first: signed-out visitors can still browse public menus. If they chose to stay
  // with an unsaved order, they stay signed in too.
  const failure = await router.push({ name: 'home' })
  if (isNavigationFailure(failure, NavigationFailureType.aborted)) return
  stopNotifier?.()
  stopNotifier = null
  profiles.reset()
  await authStore.signOut()
}
</script>

<template>
  <nav v-if="route.name !== 'login'" class="bg-band text-band-foreground dark:border-b" aria-label="Main">
    <div class="page flex h-16 items-center gap-1">
      <Button as-child variant="ghost" class="-ml-3 px-3 decoration-2 underline-offset-8 aria-[current=page]:underline">
        <RouterLink :to="{ name: 'home' }">Home</RouterLink>
      </Button>
      <Button v-if="authStore.user" as-child variant="ghost" class="px-3 decoration-2 underline-offset-8 aria-[current=page]:underline">
        <RouterLink :to="{ name: 'my-menus' }">My menus</RouterLink>
      </Button>

      <ThemeToggle class="ml-auto" />

      <DropdownMenu v-if="authStore.user" :modal="false">
        <!-- Just the avatar; the menu opens on click. -->
        <DropdownMenuTrigger as-child>
          <!-- Negative margin: keeps the 32px avatar lined up with the page's right edge. -->
          <Button
            variant="ghost"
            size="icon"
            class="-mr-1.5 rounded-full md:-mr-0.5"
            :aria-label="`Account menu for ${myName}`"
            :title="myName"
          >
            <UserAvatar :uid="authStore.user.uid" :name="authStore.user.displayName || ''" :size="32" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-52">
          <DropdownMenuLabel class="truncate text-sm text-foreground">{{ myName }}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem as-child>
            <RouterLink :to="{ name: 'my-menus' }"><ClipboardList />My menus</RouterLink>
          </DropdownMenuItem>
          <DropdownMenuItem as-child>
            <RouterLink :to="{ name: 'profile' }"><User />Profile</RouterLink>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem @select="signOut"><LogOut />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <!-- Signed out: browsing only. -->
      <Button v-else as-child variant="outline">
        <RouterLink :to="{ name: 'login', query: { redirect: route.fullPath } }">Sign in</RouterLink>
      </Button>
    </div>
  </nav>
  <!-- Login page: theme switch in the corner. -->
  <div v-else class="absolute top-0 right-0 p-3 text-band-foreground">
    <ThemeToggle />
  </div>

  <main class="flex-[1_0_auto]" :class="route.name === 'login' ? 'bg-band' : ''">
    <!-- Remount pages when someone signs in or out, so they reload with the right access. -->
    <RouterView v-if="pageAllowed" :key="authStore.user?.uid || 'guest'" />
  </main>

  <footer class="border-t" :class="route.name === 'login' ? '' : 'mt-16'">
    <div class="page flex flex-col gap-2 py-6 text-xs leading-relaxed text-muted-foreground">
      <span>© {{ year }} Wut Manintu</span>
      <span>
        Built with
        <template v-for="(t, i) in tools" :key="t.name"
          ><a :href="t.url" target="_blank" rel="noopener" class="underline underline-offset-4 hover:text-foreground">{{ t.name }}</a
          ><template v-if="i < tools.length - 1">, </template></template
        >
      </span>
    </div>
  </footer>

  <ToastHost />
  <ConfirmDialog />
</template>
