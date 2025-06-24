<template>
  <v-card
    class="menu-card d-flex flex-column"
    @click="goToMenuDetail"
    hover
    elevation="2"
    height="200"
  >
    <!-- Menu Title and Status -->
    <v-card-title class="d-flex justify-space-between align-start pb-2">
      <span class="text-h6 font-weight-bold">
        {{ menu.data.title || menu.data.name }}
      </span>
      <v-chip
        v-if="menu.data.active !== undefined"
        :color="menu.data.active ? 'success' : 'grey lighten-2'"
        size="x-small"
        variant="flat"
      >
        {{ menu.data.active ? 'Active' : 'Expired' }}
      </v-chip>
    </v-card-title>

    <!-- Menu Description (Main Content Area) -->
    <v-card-text class="flex-grow-1 py-2">
      <div
        v-if="menu.data.description || menu.data.desc"
        class="text-body-1 text-medium-emphasis"
      >
        {{ menu.data.description || menu.data.desc }}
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
        {{ formatTimestamp(menu.data.created_date || menu.data.timestamp) }}
      </div>
    </v-card-actions>
  </v-card>
</template>

<script>
import { formatUnixTimestamp } from '../utils/formatDateTime.js'
export default {
  props: ['menu'],
  methods: {
    formatTimestamp(timestamp) {
      if (timestamp) {
        return formatUnixTimestamp(timestamp.seconds)
      }
    },
    goToMenuDetail() {
      // Navigate to menu detail with ID
      this.$router.push({
        name: 'menu-detail',
        params: { id: this.menu.id },
      })
    },
  },
}
</script>
