<template>
  <v-app>
    <!-- Show loading screen while auth state is being initialized -->
    <v-overlay
      v-if="userLoading"
      :model-value="userLoading"
      class="align-center justify-center"
    >
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      ></v-progress-circular>
      <div class="mt-4">Loading...</div>
    </v-overlay>

    <!-- Main app content -->
    <template v-if="!userLoading">
      <Navigation v-if="user" :user="user" />

      <v-main>
        <v-container fluid>
          <router-view></router-view>
        </v-container>
      </v-main>
    </template>
  </v-app>
</template>

<script>
import { mapGetters, mapActions } from "vuex";
import { auth } from "./config/firebase";
import { onAuthStateChanged } from "firebase/auth";
import Navigation from "./components/Navigation.vue";

export default {
  components: { Navigation },
  computed: {
    ...mapGetters({
      user: "Users/getUser",
      userLoading: "Users/getLoading",
    }),
  },
  mounted() {
    // Use mounted instead of created to ensure DOM is ready
    this.initAuth();
  },
  methods: {
    ...mapActions({
      setUser: "Users/setUser",
      setUserLoading: "Users/setLoading",
    }),
    initAuth() {
      this.setUserLoading(true);

      // Single auth state listener
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          this.setUser({
            id: user.uid,
            displayName: user.displayName,
            photoUrl: user.photoURL,
            email: user.email,
          });
        } else {
          this.setUser(null);
        }
        this.setUserLoading(false);
      });

      // Store unsubscribe function for cleanup
      this.$authUnsubscribe = unsubscribe;
    },
  },
  beforeUnmount() {
    // Clean up auth listener
    if (this.$authUnsubscribe) {
      this.$authUnsubscribe();
    }
  },
};
</script>

<style scoped>
/* You can add custom styles here if needed */
</style>
