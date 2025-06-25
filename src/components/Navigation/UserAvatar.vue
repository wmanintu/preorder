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
          <v-icon color="grey-darken-1">mdi-account</v-icon>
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

    // Method to navigate to user profile
    const goToUserProfile = () => {
      router.push({ name: 'user-profile' })
    }

    return {
      user,
      userLoading,
      goToUserProfile,
    }
  },
}
</script>
