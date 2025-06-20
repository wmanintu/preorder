<template>
  <v-container>
    <v-row class="mb-4">
      <v-col>
        <!-- Back Button -->
        <v-btn
          @click="backMainMenu"
          variant="text"
          prepend-icon="mdi-arrow-left"
        >
          Back
        </v-btn>
      </v-col>
    </v-row>

    <!-- Menu Info Component  -->
    <MenuInfo />

    <v-divider class="mb-6"></v-divider>

    <!-- Menu Content Component -->
    <MenuContent />
  </v-container>
</template>

<script>
import MenuInfo from './MenuInfo.vue'
import MenuContent from './MenuContent/index.vue'

export default {
  components: {
    MenuInfo,
    MenuContent,
  },
  methods: {
    backMainMenu() {
      this.$router.push({ name: 'menu-list' })
    },
  },
}
</script>

<style scoped></style>
