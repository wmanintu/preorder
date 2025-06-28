<template>
  <div class="pa-2">
    <!-- Loading state -->
    <div v-if="isLoading" class="py-8">
      <v-skeleton-loader
        type="heading, list-item-two-line, heading, list-item-two-line"
      />
    </div>

    <!-- Empty state when no items -->
    <div v-else-if="UserMenuItems.length === 0" class="text-center py-12">
      <h3 class="text-h5 mb-4 text-medium-emphasis">No items found</h3>
      <p class="text-body-1 text-medium-emphasis mb-6">
        This menu doesn't have any items yet. Add some items to get started!
      </p>

      <!-- Add Item Input for empty state -->
      <div class="max-width-600 mx-auto">
        <InputAddItem
          v-if="currentUser"
          :menu-id="menuId"
          @item-created="onItemCreated"
        />
        <v-alert v-else type="info" variant="tonal" class="text-start">
          Please log in to add items to this menu.
        </v-alert>
      </div>
    </div>

    <!-- Items content when data is available -->
    <div v-else>
      <!-- Add Item Input -->
      <InputAddItem
        v-if="currentUser"
        :menu-id="menuId"
        @item-created="onItemCreated"
        class="mb-6"
      />

      <!-- Items display -->
      <Item
        v-for="(item, index) in UserMenuItems"
        :key="item.id"
        :item="item"
        :menu-id="menuId"
        :current-user="currentUser"
      />
    </div>
  </div>
</template>

<script>
import { mapState, mapActions, mapGetters } from 'vuex'
import InputAddItem from './InputAddItem.vue'
import Item from './Item.vue'

export default {
  name: 'YourMenuTab',

  components: {
    InputAddItem,
    Item,
  },

  props: {
    menuId: {
      type: String,
      required: true,
    },
  },

  computed: {
    ...mapState('Items', ['items']),
    ...mapState('Orders', ['orders']),
    ...mapState('Users', ['user', 'userLoading']),
    ...mapGetters('Items', ['UserMenuItems']),
    ...mapGetters('Items', { itemsLoading: 'isLoading' }),
    ...mapGetters('Orders', { ordersLoading: 'isLoading' }),

    currentUser() {
      return this.user
    },

    isLoading() {
      return this.itemsLoading || this.userLoading
    },
  },

  watch: {
    menuId: {
      immediate: true,
      handler(newId) {
        if (newId) {
          this.setItemsListener(newId)
          this.getOrders(newId)
        }
      },
    },
  },

  created() {
    // Fetch items and orders for this menu when component is created
    if (this.menuId) {
      this.setItemsListener(this.menuId)
      this.getOrders(this.menuId)
    }
  },

  beforeUnmount() {
    // Clean up listeners when component is unmounted
    this.clearItemListeners()
    this.clearOrderListeners()
  },

  methods: {
    ...mapActions({
      setItemsListener: 'Items/setItemsListener',
      clearItemListeners: 'Items/clearListeners',
      getOrders: 'Orders/getOrders',
      clearOrderListeners: 'Orders/clearListeners',
    }),

    getItemName(itemId) {
      const item = this.items.find(item => item.id === itemId)
      return item ? item.name || item.item_name : 'Unknown Item'
    },

    onQuantityChanged(event) {
      // Handle quantity change event from QuantityControls component
      console.log('Quantity changed:', event)
      // Emit to parent if needed
      this.$emit('quantity-changed', event)
    },

    onQuantityError(event) {
      // Handle errors from QuantityControls component
      console.error('Quantity operation failed:', event)
      // Emit to parent if needed
      this.$emit('quantity-error', event)
    },

    onItemCreated(event) {
      // Handle successful item creation
      console.log('Item created:', event)
      // Emit to parent if needed
      this.$emit('item-created', event)
    },
  },
}
</script>

<style scoped>
.max-width-600 {
  max-width: 600px;
}
</style>
