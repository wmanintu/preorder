<template>
  <v-card
    class="menu-card d-flex flex-column"
    @click="goToItemList"
    hover
    elevation="2"
    height="200"
  >
    <!-- Menu Title -->
    <v-card-title class="text-h6 font-weight-bold pb-2">
      {{ menu.data.name }}
    </v-card-title>

    <!-- Menu Description (Main Content Area) -->
    <v-card-text class="flex-grow-1 py-2">
      <div v-if="menu.data.desc" class="text-body-1 text-medium-emphasis">
        {{ menu.data.desc }}
      </div>
      <div v-else class="text-body-2 text-disabled font-italic">
        No description provided
      </div>
    </v-card-text>

    <!-- Timestamp at Bottom -->
    <v-card-actions class="pt-0 pb-3 px-4">
      <v-spacer></v-spacer>
      <div class="text-caption text-medium-emphasis d-flex align-center">
        <v-icon size="small" class="mr-1">mdi-clock-outline</v-icon>
        {{ formatTimestamp(menu.data.timestamp) }}
      </div>
    </v-card-actions>
  </v-card>
</template>

<script>
import { formatUnixTimestamp } from '../util/formatDateTime.js'
export default {
  props: ['menu'],
  methods: {
    formatTimestamp(timestamp) {
      if (timestamp) {
        return formatUnixTimestamp(timestamp.seconds)
      }
    },
    goToItemList() {
      this.$router.push({
        name: 'item-list',
        params: { menuId: this.menu.id },
      })
    },
  },
}
</script>
