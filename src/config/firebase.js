import { initializeApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";

const config = {
  apiKey:
    import.meta.env.VITE_API_KEY || "AIzaSyAWnAZ0fkL7Tb7rd9m8SzYaSdjXp8hGau0",
  authDomain:
    import.meta.env.VITE_AUTH_DOMAIN || "preorder-8a6e9.firebaseapp.com",
  databaseURL:
    import.meta.env.VITE_DATABASE_URL ||
    "https://preorder-8a6e9.firebaseio.com",
  projectId: import.meta.env.VITE_PROJECT_ID || "preorder-8a6e9",
  storageBucket:
    import.meta.env.VITE_STORAGE_BUCKET || "preorder-8a6e9.appspot.com",
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID || "762948999290",
  appId: import.meta.env.VITE_APP_ID, // Add this for Facebook Auth
};

// Validate required config
if (!config.apiKey || !config.authDomain || !config.projectId) {
  console.error(
    "Firebase configuration is incomplete. Please check your environment variables."
  );
}

const app = initializeApp(config);

// firebase utils
const db = getFirestore(app);
const auth = getAuth(app);

// For development: connect to emulator if running locally
if (
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true"
) {
  try {
    connectAuthEmulator(auth, "http://localhost:9099");
    console.log("Connected to Firebase Auth emulator");
  } catch (error) {
    console.log("Auth emulator connection failed or already connected");
  }
}

// firebase collections
const consumersCollection = collection(db, "consumers");
const itemsCollection = collection(db, "items");
const menusCollection = collection(db, "menus");

export { db, auth, consumersCollection, itemsCollection, menusCollection };
