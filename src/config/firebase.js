import { initializeApp } from 'firebase/app'
import { getFirestore, collection } from 'firebase/firestore'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getStorage } from 'firebase/storage'

const config = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_DATABASE_URL,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
}

// Only add appId if it's provided
if (import.meta.env.VITE_APP_ID) {
  config.appId = import.meta.env.VITE_APP_ID
}

// Debug logging
console.log('Firebase config loaded:', {
  apiKey: config.apiKey ? '***set***' : 'MISSING',
  authDomain: config.authDomain,
  projectId: config.projectId,
  appId: config.appId || 'not provided (optional for email/password auth)',
})

// Validate required config
if (!config.apiKey || !config.authDomain || !config.projectId) {
  console.error(
    'Firebase configuration is incomplete. Please check your environment variables.'
  )
  console.error('Missing:', {
    apiKey: !config.apiKey,
    authDomain: !config.authDomain,
    projectId: !config.projectId,
  })
}

const app = initializeApp(config)

// firebase utils
const db = getFirestore(app)
const auth = getAuth(app)
const storage = getStorage(app)

// For development: connect to emulator if running locally
if (
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true'
) {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099')
    console.log('Connected to Firebase Auth emulator')
  } catch (error) {
    console.log('Auth emulator connection failed or already connected')
  }
}

// firebase collections
const itemsCollection = collection(db, 'items')
const menusCollection = collection(db, 'menus')
const ordersCollection = collection(db, 'orders')
const usersCollection = collection(db, 'users')
const logsCollection = collection(db, 'logs')

export {
  db,
  auth,
  storage,
  itemsCollection,
  menusCollection,
  ordersCollection,
  usersCollection,
  logsCollection,
}
