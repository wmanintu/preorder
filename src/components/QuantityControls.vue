<template>
  <div class="d-flex align-center ga-4">
    <!-- Loading spinner when orders are loading -->
    <div v-if="ordersLoading">
      <v-progress-circular
        indeterminate
        color="primary"
        size="24"
        class="mx-2"
      />
    </div>

    <!-- Quantity controls when not loading -->
    <template v-else>
      <!-- Menu Inactive Overlay -->
      <div v-if="!isMenuActive" class="position-relative">
        <v-tooltip location="top">
          <template v-slot:activator="{ props }">
            <div v-bind="props" class="disabled-controls">
              <v-btn
                icon="mdi-minus"
                size="small"
                variant="outlined"
                disabled
              />

              <div class="mx-3 mt-2">
                <span class="text-h2 text-disabled">{{ displayQuantity }}</span>
              </div>

              <v-btn icon="mdi-plus" size="small" variant="outlined" disabled />
            </div>
          </template>
          <span>Menu is inactive - orders cannot be modified</span>
        </v-tooltip>
      </div>

      <!-- Active Menu Controls -->
      <template v-else>
        <v-btn
          icon="mdi-minus"
          size="small"
          variant="outlined"
          :disabled="quantity === 0 || loading"
          :loading="loading && operation === 'decrement'"
          @click="handleDecrement"
        />

        <div class="mx-3 mt-2" :class="{ 'loading-pulse': loading }">
          <span
            class="text-h2"
            :class="{ 'text-success': displayQuantity > 0 }"
            >{{ displayQuantity }}</span
          >
        </div>

        <v-btn
          icon="mdi-plus"
          size="small"
          variant="outlined"
          :disabled="loading"
          :loading="loading && operation === 'increment'"
          @click="handleIncrement"
        />
      </template>
    </template>
  </div>
</template>

<script>
import { mapActions, mapGetters, mapState } from 'vuex'

export default {
  name: 'QuantityControls',

  props: {
    itemId: {
      type: String,
      required: true,
    },
    menuId: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    userDisplayName: {
      type: String,
      required: true,
    },
    userEmail: {
      type: String,
      default: 'unknown@example.com',
    },
    quantity: {
      type: Number,
      required: true,
      default: 0,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },

  data() {
    return {
      loading: false,
      operation: null, // 'increment' or 'decrement'
      expectedQuantity: null, // Track what we expect the quantity to be
      optimisticQuantity: null, // For immediate UI feedback
    }
  },

  watch: {
    // Watch for quantity changes to clear loading state
    quantity(newQuantity, oldQuantity) {
      if (this.loading && this.expectedQuantity !== null) {
        // Check if the quantity has reached our expected value
        if (newQuantity === this.expectedQuantity) {
          this.clearLoadingState()
        }
      }
    },
  },

  computed: {
    ...mapGetters('Orders', ['getOrderIdByUserAndItem']),
    ...mapGetters('Orders', { ordersLoading: 'isLoading' }),
    ...mapGetters('Menus', ['getMenu']),

    orderId() {
      return this.getOrderIdByUserAndItem(this.userId, this.itemId)
    },

    displayQuantity() {
      // Show optimistic quantity during loading, otherwise show actual quantity
      return this.optimisticQuantity !== null
        ? this.optimisticQuantity
        : this.quantity
    },

    currentMenu() {
      return this.getMenu
    },

    isMenuActive() {
      // Check if current menu is active
      return this.currentMenu?.data?.active === true
    },
  },

  methods: {
    ...mapActions('Orders', [
      'incrementOrderQuantity',
      'createOrder',
      'decrementOrderQuantity',
    ]),

    clearLoadingState() {
      // Clear loading state with a small delay for smooth UX
      setTimeout(() => {
        this.loading = false
        this.operation = null
        this.expectedQuantity = null
        this.optimisticQuantity = null
      }, 100)
    },

    async handleIncrement() {
      if (this.disabled || this.loading || !this.isMenuActive) return

      this.loading = true
      this.operation = 'increment'
      this.expectedQuantity = this.quantity + 1
      this.optimisticQuantity = this.quantity + 1 // Immediate UI feedback

      try {
        if (this.orderId) {
          // Update existing order using the new convenience method
          await this.incrementOrderQuantity({
            orderId: this.orderId,
          })
        } else {
          // Create new order
          await this.createOrder({
            item_id: this.itemId,
            menu_id: this.menuId,
            user_id: this.userId,
            user_display_name: this.userDisplayName,
            user_email: this.userEmail,
            quantity: 1,
          })
        }

        this.$emit('quantity-changed', {
          itemId: this.itemId,
          quantity: this.expectedQuantity,
          operation: 'increment',
        })

        // Fallback timeout in case the watcher doesn't trigger
        setTimeout(() => {
          if (this.loading) {
            this.clearLoadingState()
          }
        }, 2000)
      } catch (error) {
        console.error('Error incrementing quantity:', error)
        this.$emit('error', {
          operation: 'increment',
          error: error.message,
        })
        // Clear loading immediately on error
        this.loading = false
        this.operation = null
        this.expectedQuantity = null
        this.optimisticQuantity = null
      }
    },

    async handleDecrement() {
      if (
        this.disabled ||
        this.loading ||
        this.quantity === 0 ||
        !this.isMenuActive
      )
        return

      this.loading = true
      this.operation = 'decrement'
      this.expectedQuantity = Math.max(0, this.quantity - 1)
      this.optimisticQuantity = Math.max(0, this.quantity - 1) // Immediate UI feedback

      try {
        if (this.orderId) {
          // Update existing order using the new convenience method
          await this.decrementOrderQuantity({
            orderId: this.orderId,
            deleteIfZero: false, // Keep the order even if quantity becomes 0
          })

          this.$emit('quantity-changed', {
            itemId: this.itemId,
            quantity: this.expectedQuantity,
            operation: 'decrement',
          })

          // Fallback timeout in case the watcher doesn't trigger
          setTimeout(() => {
            if (this.loading) {
              this.clearLoadingState()
            }
          }, 2000)
        }
      } catch (error) {
        console.error('Error decrementing quantity:', error)
        this.$emit('error', {
          operation: 'decrement',
          error: error.message,
        })
        // Clear loading immediately on error
        this.loading = false
        this.operation = null
        this.expectedQuantity = null
        this.optimisticQuantity = null
      }
    },
  },
}
</script>

<style scoped>
@keyframes pulse {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
  100% {
    opacity: 1;
  }
}

.loading-pulse {
  animation: pulse 1.5s ease-in-out infinite;
}

.text-disabled {
  opacity: 0.6;
  color: rgb(var(--v-theme-on-surface)) !important;
}

.disabled-controls {
  display: flex;
  align-items: center;
  gap: 16px;
  opacity: 0.5;
  pointer-events: none;
}
</style>
