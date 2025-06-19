<template>
  <div>
    <!-- Skeleton Loading State -->
    <template v-if="userLoading">
      <div class="d-flex align-center ga-0">
        <v-skeleton-loader type="avatar"></v-skeleton-loader>

        <v-skeleton-loader
          type="list-item-two-line"
          width="100"
        ></v-skeleton-loader>
      </div>
    </template>

    <!-- User Data State -->
    <template v-else>
      <div class="d-flex align-center pa-2 px-4">
        <v-avatar size="40" class="mr-3">
          <span class="text-h6">{{ user?.displayName?.charAt(0) || 'U' }}</span>
        </v-avatar>

        <div>
          <div class="text-body-2 text-medium-emphasis d-none d-sm-block">
            Hello 👋,
          </div>
          <div class="text-subtitle-1 font-weight-medium">
            {{ user?.displayName || 'User' }}
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useStore } from 'vuex'
export default {
  setup() {
    const store = useStore()

    // Get user from Vuex store using computed
    const user = computed(() => store.getters['Users/getUser'])
    const userLoading = computed(() => store.getters['Users/getLoading'])

    return {
      user,
      userLoading,
    }
  },
}
</script>

<style scoped></style>
