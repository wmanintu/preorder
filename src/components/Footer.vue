<template>
  <v-footer class="text-center d-flex flex-column">
    <div class="pa-4">
      <div class="text-body-2 text-medium-emphasis mb-2">
        <strong>PreOrder</strong> - Real-time collaborative ordering platform
      </div>

      <v-divider class="my-3"></v-divider>

      <div class="d-flex flex-column flex-sm-row justify-center align-center">
        <div class="text-body-2 text-medium-emphasis">
          © {{ currentYear }} PreOrder. All rights reserved.
        </div>

        <v-divider
          vertical
          class="mx-3 d-none d-sm-block"
          style="height: 16px"
        ></v-divider>

        <div class="text-body-2 text-medium-emphasis mt-2 mt-sm-0">
          Developed by <strong class="text-primary">Wut Manintu</strong>
        </div>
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
