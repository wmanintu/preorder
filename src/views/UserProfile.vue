<template>
  <div class="px-4">
    <!-- Back Button -->
    <v-btn
      @click="goBack"
      variant="text"
      prepend-icon="mdi-arrow-left"
      class="mb-6"
    >
      Back
    </v-btn>

    <!-- Page Title -->
    <h1 class="text-h4 mb-8">Profile</h1>

    <!-- User Avatar Section -->
    <div class="d-flex align-center mb-8">
      <v-avatar size="120" color="grey-lighten-4" class="mr-6">
        <v-img v-if="user?.photoURL" :src="user.photoURL" alt="Profile Photo" />
        <v-icon v-else size="60" color="grey-darken-1">mdi-account</v-icon>
      </v-avatar>

      <!-- User Basic Info -->
      <div>
        <h2 class="text-h5 mb-2">
          {{ user?.displayName || 'Anonymous User' }}
        </h2>
        <p class="text-body-1 text-medium-emphasis">
          {{ user?.email || 'No email provided' }}
        </p>
      </div>
    </div>

    <!-- Detailed User Information -->
    <v-divider class="mb-6"></v-divider>

    <div class="user-details">
      <div class="mb-4">
        <h3 class="text-h6 text-medium-emphasis mb-2">Display Name</h3>
        <p class="text-body-1">{{ user?.displayName || 'Not provided' }}</p>
      </div>

      <div class="mb-4">
        <h3 class="text-h6 text-medium-emphasis mb-2">Email Address</h3>
        <p class="text-body-1">{{ user?.email || 'Not provided' }}</p>
      </div>

      <div class="mb-4">
        <h3 class="text-h6 text-medium-emphasis mb-2">Account Status</h3>
        <v-chip
          :color="user?.emailVerified ? 'success' : 'warning'"
          size="small"
          variant="tonal"
        >
          {{ user?.emailVerified ? 'Verified' : 'Unverified' }}
        </v-chip>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'

export default {
  computed: {
    ...mapGetters({
      user: 'Users/getUser',
    }),
  },
  methods: {
    goBack() {
      this.$router.go(-1)
    },
  },
}
</script>
