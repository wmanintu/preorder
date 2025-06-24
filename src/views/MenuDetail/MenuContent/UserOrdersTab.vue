<template>
  <div>
    <!-- Loading state -->
    <div v-if="isLoading" class="py-8">
      <v-skeleton-loader type="list-item-three-line@3" />
    </div>

    <!-- Empty state when no users with orders -->
    <div v-else-if="usersWithOrders.length === 0" class="text-center py-12">
      <h2 class="mb-4 text-medium-emphasis">No orders found</h2>
      <p class="text-body-1 text-medium-emphasis mb-6">
        No one has placed any orders for this menu yet.
      </p>
    </div>

    <!-- Users with Orders Content -->
    <div v-else>
      <div>
        <div
          v-for="(user, index) in usersWithOrders"
          :key="user.user_id"
          class="mb-4"
        >
          <div class="d-flex align-center justify-space-between">
            <div>
              <h4 class="text-h4">{{ user.user_display_name }}</h4>
            </div>
            <div class="font-weight-bold text-right">
              <h1>{{ user.total_quantity }}</h1>
              <div class="text-body-2">total items</div>
            </div>
          </div>

          <!-- User's ordered items -->
          <div class="d-flex flex-wrap gap-2 mb-3">
            <div v-for="item in user.items_ordered" :key="item.order_id">
              <span class="text-subtitle-2 font-italic font-weight-thin">{{
                item.item_name
              }}</span>
              <span class="ml-2 text-subtitle-2 font-weight-thin"
                >×{{ item.quantity }}</span
              >
            </div>
          </div>

          <!-- Divider between users (except last one) -->
          <v-divider v-if="index < usersWithOrders.length - 1" class="my-4" />
        </div>
      </div>

      <!-- Summary Footer -->
      <!-- <div class="d-flex justify-space-between align-center">
        <div>
          <h4 class="text-h6 font-weight-bold mb-1">Customer Summary</h4>
          <div class="text-body-2 text-medium-emphasis">
            {{ usersWithOrders.length }} customer{{
              usersWithOrders.length !== 1 ? 's' : ''
            }}
            with orders
          </div>
        </div>
        <div class="text-right">
          <div class="text-h6 font-weight-bold">
            {{ totalQuantityAcrossAllUsers }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            total items ordered
          </div>
        </div>
      </div> -->
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'

export default {
  name: 'UserOrdersTab',

  props: {
    menuId: {
      type: String,
      required: true,
    },
  },

  computed: {
    ...mapGetters('Items', ['MenuOrdersByUser']),

    usersWithOrders() {
      return this.MenuOrdersByUser(this.menuId)
    },

    isLoading() {
      // You can implement loading state logic here if needed
      return false
    },

    totalQuantityAcrossAllUsers() {
      return this.usersWithOrders.reduce(
        (total, user) => total + user.total_quantity,
        0
      )
    },

    totalUniqueItems() {
      const allItems = new Set()
      this.usersWithOrders.forEach(user => {
        user.items_ordered.forEach(item => {
          allItems.add(item.item_id)
        })
      })
      return allItems.size
    },
  },
}
</script>

<style scoped>
/* Custom styling to match OrderSummaryTab */
.gap-2 > div {
  margin-right: 8px;
  margin-bottom: 8px;
}

.gap-2 > div:not(:last-child)::after {
  content: ',';
  margin-left: 2px;
}
</style>
