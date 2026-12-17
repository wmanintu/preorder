import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

// Live cache of users/{uid} documents (name + picture), shared by every component.
export const useProfilesStore = defineStore('profiles', () => {
  const profiles = reactive({})
  const subscriptions = {}

  function watch(uid) {
    if (!uid || subscriptions[uid]) return
    subscriptions[uid] = onSnapshot(
      doc(db, 'users', uid),
      (snap) => (profiles[uid] = snap.exists() ? snap.data() : null),
      () => {}, // e.g. signed out: keep whatever we had
    )
  }

  function reset() {
    Object.entries(subscriptions).forEach(([uid, unsub]) => {
      unsub()
      delete subscriptions[uid]
      delete profiles[uid]
    })
  }

  return { profiles, watch, reset }
})
