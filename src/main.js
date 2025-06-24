import { createApp } from 'vue'
import App from './App.vue'
import router from './config/router'
import store from './store'

// Use optimized Vuetify plugin
import vuetify from './plugins/vuetify'
import '@mdi/font/css/materialdesignicons.css'

// Toast notifications
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'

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
