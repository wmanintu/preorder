<template>
  <v-app-bar app>
    <v-spacer></v-spacer>

    <!-- Controls Section at End -->
    <div class="d-flex align-center pa-2 px-4 ga-2">
      <!-- Theme Toggle -->
      <ThemeButton />
    </div>
    <v-divider vertical></v-divider>

    <div class="d-flex align-center pa-2 px-4 ga-2">
      <!-- User Avatar Menu -->
      <UserAvatar />
    </div>
  </v-app-bar>
</template>

<script>
import UserAvatar from './UserAvatar.vue'
import ThemeButton from './ThemeButton.vue'

export default {
  components: {
    UserAvatar,
    ThemeButton,
  },
  methods: {
    goToMenuList() {
      this.$router.push({ name: 'menu-list' })
    },
  },
}
</script>
