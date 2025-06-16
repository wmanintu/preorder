<template>
  <div class="item-container">
    <v-card class="item-card" variant="outlined">
      <v-card-text>
        <div class="item-name">{{ item.item_name }}</div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
export default {
  props: ["item"],
};
</script>

<style scoped>
.item-container {
  margin: 10px 0px;
}

.item-card {
  transition: all 0.3s ease;
}

.item-card:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
}

.item-name {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}
</style>
