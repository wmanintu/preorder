<template>
  <v-card
    class="menu-card d-flex flex-column"
    @click="goToItemList"
    hover
    elevation="2"
    height="200"
  >
    <v-card-title class="menu-title flex-shrink-0">
      {{ menu.data.name }}
    </v-card-title>
    <v-card-subtitle class="menu-time text-medium-emphasis flex-shrink-0">
      {{ formatTimestamp(menu.data.timestamp) }}
    </v-card-subtitle>
    <v-card-text class="menu-description flex-grow-1 d-flex align-start">
      <div v-if="menu.data.desc" class="text-body-2">
        {{ menu.data.desc }}
      </div>
      <div v-else class="text-body-2 text-disabled">
        No description provided
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
import { formatUnixTimestamp } from "../util/formatDateTime.js";
export default {
  props: ["menu"],
  methods: {
    formatTimestamp(timestamp) {
      if (timestamp) {
        return formatUnixTimestamp(timestamp.seconds);
      }
    },
    goToItemList() {
      this.$router.push({
        name: "item-list",
        params: { menuId: this.menu.id },
      });
    },
  },
};
</script>
