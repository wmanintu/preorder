<template>
  <v-footer class="text-center d-flex flex-column" height="auto" padded>
    <div class="pa-2">
      <div class="text-caption text-medium-emphasis mb-1">
        <strong class="text-primary">PreOrder</strong> - Real-time collaborative
        ordering
      </div>

      <v-divider class="my-2 opacity-60"></v-divider>

      <div class="d-flex flex-column flex-sm-row justify-center align-center">
        <div class="text-caption text-medium-emphasis">
          © {{ currentYear }} PreOrder. All rights reserved.
        </div>

        <v-divider
          vertical
          class="mx-2 d-none d-sm-block opacity-60"
          style="height: 12px"
        ></v-divider>

        <div class="text-caption text-medium-emphasis mt-1 mt-sm-0">
          Developed with ❤️ by <strong class="text-primary">Wut Manintu</strong>
        </div>
      </div>

      <div
        class="text-overline text-disabled mt-1"
        style="font-size: 10px !important"
      >
        Vue.js • Vuetify • Firebase
      </div>
    </div>
  </v-footer>
</template>

<script>
export default {
  name: 'AppFooter',
  computed: {
    currentYear() {
      return new Date().getFullYear()
    },
  },
}
</script>

<style scoped>
.v-footer {
  margin-top: auto;
}
</style>
