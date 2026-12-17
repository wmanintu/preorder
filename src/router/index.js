import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import MenuView from '../views/MenuView.vue'
import MenuEditView from '../views/MenuEditView.vue'
import ProfileView from '../views/ProfileView.vue'
import JoinView from '../views/JoinView.vue'
import MyMenusView from '../views/MyMenusView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Open menus' } }, // guests can browse public menus
    { path: '/login', name: 'login', component: LoginView, meta: { title: 'Sign in' } },
    { path: '/join/:id', name: 'join', component: JoinView, props: true, meta: { requiresAuth: true, title: 'Join menu' } },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { requiresAuth: true, title: 'Your profile' } },
    { path: '/my-menus', name: 'my-menus', component: MyMenusView, meta: { requiresAuth: true, title: 'My menus' } },
    { path: '/menus/new', name: 'menu-new', component: MenuEditView, meta: { requiresAuth: true, title: 'New menu' } },
    { path: '/menus/:id', name: 'menu', component: MenuView, props: true, meta: { title: 'Menu' } }, // guests: read-only
    { path: '/menus/:id/edit', name: 'menu-edit', component: MenuEditView, props: true, meta: { requiresAuth: true, title: 'Edit menu' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView, meta: { title: 'Page not found' } },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  await authStore.init()
  if (to.meta.requiresAuth && !authStore.user) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'login' && authStore.user) {
    return { name: 'home' }
  }
})

// The browser tab shows what the page is (no app name). The menu page replaces this
// with the menu's own title once it has loaded.
router.afterEach((to, from) => {
  if (from.name && to.path === from.path) return // only the ?tab= changed: keep the menu's title
  document.title = to.meta.title || 'Menus'
})

export default router
