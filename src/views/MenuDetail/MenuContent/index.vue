<template>
  <div>
    <v-tabs v-model="activeTab" align-tabs="start" color="primary">
      <v-tab value="your-menu"> Your menu </v-tab>
      <v-tab value="order-summary"> Order Summary </v-tab>
      <v-tab value="user-orders"> Customer Orders </v-tab>
    </v-tabs>

    <v-tabs-window v-model="activeTab" class="mt-4">
      <v-tabs-window-item value="your-menu">
        <YourMenuTab
          :menu-id="menuId"
          @item-created="onItemCreated"
          @quantity-changed="onQuantityChanged"
          @quantity-error="onQuantityError"
        />
      </v-tabs-window-item>
      <v-tabs-window-item value="order-summary">
        <OrderSummaryTab :menu-id="menuId" />
      </v-tabs-window-item>
      <v-tabs-window-item value="user-orders">
        <UserOrdersTab :menu-id="menuId" />
      </v-tabs-window-item>
    </v-tabs-window>
  </div>
</template>

<script>
import YourMenuTab from './YourMenuTab.vue'
import OrderSummaryTab from './OrderSummaryTab.vue'
import UserOrdersTab from './UserOrdersTab.vue'

export default {
  name: 'MenuContent',

  props: {
    menuId: {
      type: String,
      required: true,
    },
  },

  components: {
    YourMenuTab,
    OrderSummaryTab,
    UserOrdersTab,
  },

  data() {
    return {
      activeTab: 'your-menu',
    }
  },

  methods: {
    onQuantityChanged(event) {
      // Handle quantity change event from YourMenuTab component
      console.log('Quantity changed:', event)
      // Add any parent-level logic here if needed
    },

    onQuantityError(event) {
      // Handle errors from YourMenuTab component
      console.error('Quantity operation failed:', event)
      // Add error handling logic here if needed
    },

    onItemCreated(event) {
      // Handle successful item creation from YourMenuTab component
      console.log('Item created:', event)
      // Add any parent-level logic here if needed
    },
  },
}
</script>

<style scoped></style>
