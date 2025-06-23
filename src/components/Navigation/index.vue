<template>
  <v-app-bar app>
    <!-- User Welcome Section at Start -->
    <UserProfile />
    <v-divider vertical></v-divider>

    <v-spacer></v-spacer>

    <!-- Controls Section at End -->
    <div class="d-flex align-center pa-2 px-4 ga-2">
      <!-- Theme Toggle -->
      <ThemeButton />
    </div>
    <v-divider vertical></v-divider>

    <div class="d-flex align-center pa-2 px-4 ga-2">
      <!-- Sign Out Button -->
      <SignOutButton />
    </div>
  </v-app-bar>
</template>

<script>
import UserProfile from './UserProfile.vue'
import ThemeButton from './ThemeButton.vue'
import SignOutButton from './SignOutButton.vue'

export default {
  components: {
    UserProfile,
    ThemeButton,
    SignOutButton,
  },
}
</script>
