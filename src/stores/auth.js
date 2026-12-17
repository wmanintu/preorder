import { defineStore } from 'pinia'
import { ref, shallowRef, triggerRef } from 'vue'
import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase'

export const useAuthStore = defineStore('auth', () => {
  // shallowRef: keep Firebase's User object as-is instead of wrapping it in a deep proxy.
  const user = shallowRef(null)
  const ready = ref(false)
  let readyPromise = null

  // Resolves once Firebase has told us whether someone is signed in.
  function init() {
    if (!readyPromise) {
      readyPromise = new Promise((resolve) => {
        onAuthStateChanged(auth, (u) => {
          user.value = u
          ready.value = true
          if (u) saveProfile(u)
          resolve()
        })
      })
    }
    return readyPromise
  }

  async function saveProfile(u) {
    try {
      await setDoc(
        doc(db, 'users', u.uid),
        {
          displayName: u.displayName || u.email?.split('@')[0] || 'Friend',
          photoURL: u.photoURL || null,
          lastSeenAt: serverTimestamp(),
        },
        { merge: true },
      )
    } catch (err) {
      console.error('Could not save profile', err)
    }
  }

  async function signInWithGoogle() {
    await signInWithPopup(auth, new GoogleAuthProvider())
  }

  async function signInWithEmail(email, password) {
    await signInWithEmailAndPassword(auth, email, password)
  }

  async function signUpWithEmail(displayName, email, password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName })
    user.value = cred.user
    triggerRef(user) // same object, new displayName: tell Vue to re-render
    await saveProfile(cred.user)
  }

  async function signOut() {
    await firebaseSignOut(auth)
  }

  async function updateDisplayName(displayName) {
    await updateProfile(auth.currentUser, { displayName })
    triggerRef(user)
    await setDoc(doc(db, 'users', auth.currentUser.uid), { displayName }, { merge: true })
  }

  // dataUrl: small JPEG from resizeToSquareDataUrl(), or null to remove the picture.
  async function updatePhoto(dataUrl) {
    await setDoc(doc(db, 'users', auth.currentUser.uid), { photoData: dataUrl }, { merge: true })
  }

  /**
   * Email a password-reset link (Firebase sends it and hosts the reset page).
   * The link's Continue button brings the person back to the sign-in page.
   */
  async function sendPasswordReset(email) {
    await sendPasswordResetEmail(auth, email, { url: `${window.location.origin}/login` })
  }

  return { sendPasswordReset,
    user,
    ready,
    init,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    updateDisplayName,
    updatePhoto,
  }
})
