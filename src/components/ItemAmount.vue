<template>
  <v-card
    v-if="item.total > 0"
    class="item-amount-card mb-3"
    variant="outlined"
  >
    <v-card-text>
      <v-row align="center">
        <v-col cols="8">
          <h3 class="item-name">{{ item.name }}</h3>
        </v-col>
        <v-col cols="4" class="text-right">
          <v-chip color="primary" variant="elevated" size="large">
            {{ item.total }}
          </v-chip>
        </v-col>
      </v-row>

      <v-divider class="my-2"></v-divider>

      <div class="consumers-list">
        <v-chip
          v-for="(consumer, index) in item.consumers"
          :key="index"
          class="consumer-chip ma-1"
          size="small"
          variant="outlined"
        >
          {{ consumer }}
        </v-chip>
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
export default {
  props: ["item"],
};
</script>

<style scoped>
.item-amount-card {
  transition: all 0.3s ease;
}

.item-amount-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.item-name {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.consumers-list {
  min-height: 32px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.consumer-chip {
  font-style: italic;
  font-size: 0.75rem;
}
</style>
