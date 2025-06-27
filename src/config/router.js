import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './firebase'
import { onAuthStateChanged } from 'firebase/auth'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import ForgotPassword from '../views/ForgotPassword.vue'
import ResetPassword from '../views/ResetPassword.vue'
import MenuList from '../views/MenuList.vue'
import CreateMenuForm from '../views/CreateMenuForm.vue'
import UpdateMenuForm from '../views/UpdateMenuForm.vue'
import MenuDetail from '../views/MenuDetail/index.vue'
import UserProfile from '../views/UserProfile.vue'
import NotFound from '../views/NotFound.vue'

const routes = [
  {
    path: '/',
    name: 'login',
    component: Login,
    meta: { requiresGuest: true }, // Only allow if not authenticated
  },
  {
    path: '/register',
    name: 'register',
    component: Register,
    meta: { requiresGuest: true }, // Only allow if not authenticated
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: ForgotPassword,
    meta: { requiresGuest: true }, // Only allow if not authenticated
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: ResetPassword,
    meta: { requiresGuest: true }, // Only allow if not authenticated
  },
  {
    path: '/menu-list',
    name: 'menu-list',
    component: MenuList,
    meta: { requiresAuth: true }, // Require authentication
  },
  {
    path: '/menu-list/new',
    name: 'menu-form-create',
    component: CreateMenuForm,
    meta: { requiresAuth: true }, // Require authentication
  },
  {
    path: '/menu-list/:id',
    name: 'menu-detail',
    component: MenuDetail,
    props: true,
    meta: { requiresAuth: true }, // Require authentication
  },
  {
    path: '/menu-list/:id/edit',
    name: 'menu-form-edit',
    component: UpdateMenuForm,
    props: true,
    meta: { requiresAuth: true }, // Require authentication
  },
  {
    path: '/profile',
    name: 'user-profile',
    component: UserProfile,
    meta: { requiresAuth: true }, // Require authentication
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFound,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Track auth state initialization
let authStateInitialized = false

// Promise to wait for auth state to be initialized
const waitForAuthInit = () => {
  return new Promise(resolve => {
    if (authStateInitialized) {
      console.log(
        'Auth already initialized, current user:',
        auth.currentUser ? 'authenticated' : 'not authenticated'
      )
      resolve(auth.currentUser)
      return
    }

    console.log('Waiting for auth state initialization...')
    const unsubscribe = onAuthStateChanged(auth, user => {
      console.log(
        'Auth state changed, user:',
        user ? 'authenticated' : 'not authenticated'
      )
      authStateInitialized = true
      unsubscribe()
      resolve(user)
    })
  })
}

// Global navigation guard
router.beforeEach(async (to, from, next) => {
  console.log(`Navigating to: ${to.name}, from: ${from.name}`)

  // Wait for auth state to be initialized on first navigation
  const currentUser = await waitForAuthInit()
  console.log(
    'Current user in router guard:',
    currentUser ? 'authenticated' : 'not authenticated'
  )

  // Check if route requires authentication
  if (to.meta.requiresAuth && !currentUser) {
    console.log(
      'Redirecting to login - auth required but user not authenticated'
    )
    next({ name: 'login' })
    return
  }

  // Check if route requires guest (not logged in)
  if (to.meta.requiresGuest && currentUser) {
    console.log(
      'Redirecting to menu-list - user is authenticated but trying to access guest-only route'
    )
    next({ name: 'menu-list' })
    return
  }

  console.log('Allowing navigation')
  // Allow navigation
  next()
})

export default router
