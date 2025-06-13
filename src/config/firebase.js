import { initializeApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const config = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: "preorder-8a6e9.firebaseapp.com",
  databaseURL: "https://preorder-8a6e9.firebaseio.com",
  projectId: "preorder-8a6e9",
  storageBucket: "preorder-8a6e9.appspot.com",
  messagingSenderId: "762948999290",
};

const app = initializeApp(config);

// firebase utils
const db = getFirestore(app);
const auth = getAuth(app);

// firebase collections
const consumersCollection = collection(db, "consumers");
const itemsCollection = collection(db, "items");
const menusCollection = collection(db, "menus");

export { db, auth, consumersCollection, itemsCollection, menusCollection };
