<template>
  <v-footer class="text-center pa-3" height="auto">
    <div class="w-100">
      <!-- Main app info - smaller text -->
      <div class="text-body-2 text-medium-emphasis mb-2">
        <strong>PreOrder</strong> v{{ appVersion }} - Real-time collaborative
        ordering
      </div>

      <!-- Copyright and developer info - one line on larger screens -->
      <div
        class="d-flex flex-column flex-sm-row justify-center align-center text-body-2 text-medium-emphasis"
      >
        <span>© {{ currentYear }} PreOrder. All rights reserved.</span>

        <v-divider
          vertical
          class="mx-2 d-none d-sm-block"
          style="height: 12px"
        ></v-divider>

        <span class="mt-1 mt-sm-0">
          Developed by <strong class="text-primary">Wut Manintu</strong>
        </span>
      </div>
    </div>
  </v-footer>
</template>

<script>
import packageInfo from '../../package.json'

export default {
  name: 'AppFooter',
  computed: {
    currentYear() {
      return new Date().getFullYear()
    },
    appVersion() {
      return packageInfo.version
    },
  },
}
</script>
