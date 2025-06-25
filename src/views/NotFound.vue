<template>
  <v-empty-state
    headline="Whoops, 404"
    title="Page not found"
    text="The page you were looking for does not exist or has been moved."
  >
    <template v-slot:actions>
      <router-link :to="{ name: 'login' }" class="text-decoration-none">
        Take me back to safety <v-icon>mdi-arrow-right</v-icon>
      </router-link>
    </template>
  </v-empty-state>
</template>

<script>
export default {
  name: 'NotFound',
}
</script>
