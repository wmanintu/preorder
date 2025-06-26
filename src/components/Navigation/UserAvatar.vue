<template>
  <v-tooltip location="bottom">
    <template v-slot:activator="{ props }">
      <v-btn
        icon
        v-bind="props"
        :loading="userLoading"
        @click="goToUserProfile"
        class="user-avatar-button"
      >
        <v-avatar color="grey-lighten-4">
          <v-img v-if="userPhotoURL" :src="userPhotoURL" alt="Profile Photo" />
          <v-icon v-else color="grey-darken-1">mdi-account</v-icon>
        </v-avatar>
      </v-btn>
    </template>
    <span>{{ user?.displayName || 'User Profile' }}</span>
  </v-tooltip>
</template>

<script>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'

export default {
  name: 'UserAvatar',
  setup() {
    const store = useStore()
    const router = useRouter()

    // Get user from Vuex store using computed
    const user = computed(() => store.getters['Users/getUser'])
    const userLoading = computed(() => store.getters['Users/getLoading'])

    // Get user photo URL from Firestore photo_url or Firebase Auth photoURL
    const userPhotoURL = computed(() => {
      const currentUser = user.value
      // Check Firestore first (from user collection document)
      if (currentUser?.photo_url) {
        return currentUser.photo_url
      }
      // Fallback to Firebase Auth photoURL
      if (currentUser?.photoURL) {
        return currentUser.photoURL
      }
      return null
    })

    // Method to navigate to user profile
    const goToUserProfile = () => {
      router.push({ name: 'user-profile' })
    }

    return {
      user,
      userLoading,
      userPhotoURL,
      goToUserProfile,
    }
  },
}
</script>
