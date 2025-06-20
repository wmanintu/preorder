<template>
  <div>
    <!-- Loading state -->
    <div v-if="loading" class="text-center py-8">
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      ></v-progress-circular>
      <p class="mt-4 text-medium-emphasis">Loading menu items...</p>
    </div>

    <!-- Empty state when no items -->
    <div v-else-if="UserMenuItems.length === 0" class="text-center py-12">
      <v-icon size="120" color="medium-emphasis" class="mb-6"
        >mdi-food-off</v-icon
      >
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
      <v-row v-for="(item, index) in UserMenuItems" :key="item.id" class="mb-4">
        <v-col cols="12">
          <div class="pa-4">
            <div class="d-flex justify-between align-center">
              <div class="flex-grow-1">
                <h4 class="text-h4 mb-2">{{ item.name }}</h4>
                <p
                  v-if="item.price"
                  class="text-body-2 text-medium-emphasis mb-2"
                >
                  Price: ${{ item.price }}
                </p>
                <p class="text-body-2 text-medium-emphasis">
                  Created: {{ formatDate(item.created_date) }}
                </p>
              </div>

              <!-- Quantity controls -->
              <QuantityControls
                v-if="currentUser"
                :item-id="item.id"
                :menu-id="menuId"
                :user-id="currentUser.uid"
                :user-display-name="
                  currentUser.displayName || currentUser.email
                "
                :quantity="item.quantity"
              />

              <!-- Show login message if no user -->
              <div v-else class="text-body-2 text-medium-emphasis">
                Login to order
              </div>
            </div>
          </div>
        </v-col>
      </v-row>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions, mapGetters } from 'vuex'
import QuantityControls from '@/components/QuantityControls.vue'
import InputAddItem from './InputAddItem.vue'

export default {
  name: 'MenuContent',

  components: {
    QuantityControls,
    InputAddItem,
  },

  computed: {
    ...mapState('Items', ['items']),
    ...mapState('Orders', ['orders']),
    ...mapState('Users', ['user', 'userLoading']),
    ...mapGetters('Items', ['UserMenuItems']),

    menuId() {
      return this.$route.params.id
    },

    currentUser() {
      return this.user
    },

    loading() {
      // Show loading while items are being fetched or user is being authenticated
      return this.items === null || this.items === undefined || this.userLoading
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
    this.unsubItemsListener()
    this.unsubOrdersListener()
  },
  methods: {
    ...mapActions({
      setItemsListener: 'Items/setItemsListener',
      unsubItemsListener: 'Items/unsubItemsListener',
      getOrders: 'Orders/getOrders',
      unsubOrdersListener: 'Orders/unsubOrdersListener',
    }),

    formatDate(timestamp) {
      if (!timestamp) return 'Unknown'

      if (timestamp.seconds) {
        // Firestore timestamp
        const date = new Date(timestamp.seconds * 1000)
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      } else if (timestamp instanceof Date) {
        return timestamp.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      } else {
        // ISO string or other format
        const date = new Date(timestamp)
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      }
    },

    getItemName(itemId) {
      const item = this.items.find(item => item.id === itemId)
      return item ? item.name || item.item_name : 'Unknown Item'
    },

    onQuantityChanged(event) {
      // Handle quantity change event from QuantityControls component
      console.log('Quantity changed:', event)

      // You can add additional logic here if needed
      // For example, showing a success message, updating local state, etc.
    },

    onQuantityError(event) {
      // Handle errors from QuantityControls component
      console.error('Quantity operation failed:', event)

      // You could show a toast notification here
      // this.$toast.error(`Failed to ${event.operation} quantity: ${event.error}`)
    },

    onItemCreated(event) {
      // Handle successful item creation
      console.log('Item created:', event)

      // You could show a success toast notification here
      // this.$toast.success(`${event.itemName} has been added to the menu!`)

      // The items listener will automatically update the list
      // so no manual refresh is needed
    },
  },
}
</script>

<style scoped>
.max-width-600 {
  max-width: 600px;
}
</style>
