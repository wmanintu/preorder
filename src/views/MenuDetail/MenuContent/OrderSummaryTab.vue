<template>
  <div>
    <!-- Loading state -->
    <div v-if="isLoading" class="py-8">
      <v-skeleton-loader type="list-item-three-line@3" />
    </div>

    <!-- Empty state when no items with orders -->
    <div v-else-if="itemsWithOrders.length === 0" class="text-center py-12">
      <h2 class="mb-4 text-medium-emphasis">No orders found</h2>
      <p class="text-body-1 text-medium-emphasis mb-6">
        No one has placed any orders for this menu yet.
      </p>
    </div>

    <!-- Order Summary Content -->
    <div v-else>
      <div>
        <div
          v-for="(item, index) in itemsWithOrders"
          :key="item.id"
          class="mb-4"
        >
          <div class="d-flex align-center justify-space-between">
            <h4 class="text-h4">{{ item.name }}</h4>
            <div class="font-weight-bold text-right">
              <h1>{{ item.totalQuantity }}</h1>

              <div class="text-body-2">quantity</div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 mb-3">
            <div v-for="user in item.usersWhoOrdered" :key="user.order_id">
              <span class="text-subtitle-2 font-italic font-weight-thin">{{
                user.user_display_name
              }}</span>
              <span class="ml-2 text-subtitle-2 font-weight-thin"
                >×{{ user.quantity }}</span
              >
            </div>
          </div>
        </div>
      </div>

      <!-- Summary Footer -->

      <!-- <div class="d-flex justify-space-between align-center">
        <div>
          <h4 class="text-h6 font-weight-bold mb-1">Order Summary</h4>
          <p class="text-body-2 mb-0">
            {{ totalItemsWithOrders }} items with orders
          </p>
        </div>
        <div class="text-right">
          <div class="text-h4 font-weight-bold">
            {{ grandTotalQuantity }}
          </div>
          <div class="text-body-2">Total quantity</div>
        </div>
      </div> -->
    </div>
  </div>
</template>

<script>
import { mapState, mapGetters } from 'vuex'

export default {
  name: 'OrderSummaryTab',

  props: {
    menuId: {
      type: String,
      required: true,
    },
  },

  computed: {
    ...mapState('Items', { itemsLoading: 'loading' }),
    ...mapState('Orders', { ordersLoading: 'loading' }),
    ...mapGetters('Items', ['MenuItemsWithOrderSummary']),

    isLoading() {
      return this.itemsLoading || this.ordersLoading
    },

    itemsWithOrders() {
      // Only show items that have orders
      return this.MenuItemsWithOrderSummary.filter(item => item.hasOrders)
    },

    totalItemsWithOrders() {
      return this.itemsWithOrders.length
    },

    grandTotalQuantity() {
      return this.itemsWithOrders.reduce(
        (total, item) => total + item.totalQuantity,
        0
      )
    },
  },
}
</script>

<style scoped>
.order-items-container {
  padding: 0;
}

.order-item-card {
  padding: 16px 0;
}
</style>
