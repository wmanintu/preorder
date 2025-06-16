<template>
  <v-card class="consumer-amount-card mb-4" variant="outlined">
    <v-card-title class="consumer-name">
      <v-avatar size="32" class="mr-3">
        {{ consumer.user_display_name?.charAt(0) || "U" }}
      </v-avatar>
      {{ consumer.user_display_name }}
    </v-card-title>

    <v-card-text>
      <v-list density="compact">
        <v-list-item
          v-for="(item, index) in consumer.item_id_list"
          :key="index"
          class="px-0"
        >
          <template v-slot:prepend>
            <v-icon icon="mdi-food" size="small" class="mr-2"></v-icon>
          </template>

          <v-list-item-title class="item-name">
            {{ item.item_name }}
          </v-list-item-title>

          <template v-slot:append>
            <v-chip color="primary" size="small" variant="elevated">
              {{ item.amount }}
            </v-chip>
          </template>
        </v-list-item>
      </v-list>
    </v-card-text>
  </v-card>
</template>

<script>
export default {
  props: ["consumer"],
};
</script>

<style scoped>
.consumer-amount-card {
  transition: all 0.3s ease;
}

.consumer-amount-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.consumer-name {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
  display: flex;
  align-items: center;
}

.item-name {
  font-style: italic;
  color: rgb(var(--v-theme-on-surface-variant));
}
</style>
