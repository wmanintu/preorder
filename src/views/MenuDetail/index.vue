<template>
  <v-container>
    <!-- Menu Info Component  -->
    <MenuInfo :menu-id="id" />

    <v-divider class="mb-6"></v-divider>

    <!-- Menu Content Component -->
    <MenuContent :menu-id="id" />
  </v-container>
</template>

<script>
import MenuInfo from './MenuInfo.vue'
import MenuContent from './MenuContent/index.vue'

export default {
  props: {
    id: {
      type: String,
      required: true,
    },
  },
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
