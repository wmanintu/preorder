import { createApp } from 'vue'
import App from './App.vue'
import router from './config/router'
import store from './store'

// Vuetify
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'

// Toast notifications
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'

// Cache Busting Service
import '@/services/cacheBustingService' // Auto-initializes

// Development cache testing (only loads in dev mode)
if (import.meta.env.DEV) {
  import('@/utils/cacheTestUtility')
}

const vuetify = createVuetify({
  components,
  directives,
})

const app = createApp(App)

app.use(vuetify)
app.use(Toast, {
  transition: 'Vue-Toastification__bounce',
  maxToasts: 20,
  newestOnTop: true,
  position: 'bottom-left',
  timeout: 4000,
  closeOnClick: true,
  pauseOnFocusLoss: true,
  pauseOnHover: true,
  draggable: true,
})
app.use(router)
app.use(store)

app.mount('#app')
