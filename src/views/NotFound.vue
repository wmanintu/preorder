<template>
  <v-container class="fill-height">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" class="text-center">
        <v-card class="not-found-card" elevation="8">
          <v-card-text class="pa-8">
            <v-icon
              icon="mdi-alert-circle-outline"
              size="80"
              color="warning"
              class="mb-4"
            ></v-icon>
            <h1 class="display-1 mb-4">404 - Page Not Found</h1>
            <p class="text-h6 text-medium-emphasis mb-6">
              The page you're looking for doesn't exist or has been moved.
            </p>
            <v-btn
              color="primary"
              size="large"
              @click="goHome"
              prepend-icon="mdi-home"
            >
              Go to Home
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
export default {
  methods: {
    goHome() {
      this.$router.push({ name: "login" });
    },
  },
  created() {
    // Optional: Auto-redirect after a delay
    // setTimeout(() => {
    //   this.goHome();
    // }, 3000);
  },
};
</script>

<style scoped>
.not-found-card {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.9) 0%,
    rgba(255, 255, 255, 0.8) 100%
  );
  backdrop-filter: blur(10px);
}

.fill-height {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}
</style>
