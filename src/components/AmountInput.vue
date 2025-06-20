<template>
  <div class="input-container">
    <v-btn
      class="minus-btn"
      :disabled="item.amount === 0 || loading"
      @click="handleAmountInput('minus')"
      :loading="loading && lastAction === 'minus'"
      icon="mdi-minus"
      size="small"
      variant="outlined"
      color="error"
    />
    <div :class="item.amount > 0 ? 'amount-text-active' : 'amount-text'">
      {{ item.amount }}
    </div>
    <v-btn
      class="plus-btn"
      :disabled="loading"
      @click="handleAmountInput('add')"
      :loading="loading && lastAction === 'add'"
      icon="mdi-plus"
      size="small"
      variant="outlined"
      color="success"
    />
  </div>
</template>

<script>
import { mapActions } from 'vuex'
import { auth } from '../config/firebase'

export default {
  props: ['item', 'index'],
  data() {
    return {
      auth: auth,
      loading: false,
      lastAction: null,
    }
  },
  methods: {
    ...mapActions({
      updateOrder: 'Orders/updateOrder',
      createOrder: 'Orders/createOrder',
    }),
    async handleAmountInput(type) {
      this.loading = true
      this.lastAction = type

      try {
        let order = this.findExistingOrder()
        if (order) {
          let updatePayload = this.createUpdateOrderPayload(type, order.orderId)
          await this.updateOrder(updatePayload)
        } else {
          let createPayload = this.createNewOrderPayload()
          await this.createOrder(createPayload)
        }
      } catch (error) {
        console.error('Error updating amount:', error)
        this.$toast.error('Failed to update quantity. Please try again.')
      } finally {
        this.loading = false
        this.lastAction = null
      }
    },
    findExistingOrder() {
      return this.item.orders.find(
        order => order.user_id === this.auth.currentUser.uid
      )
    },
    createNewOrderPayload() {
      return {
        item_id: this.item.id,
        menu_id: this.item.menu_id,
        user_id: this.auth.currentUser.uid,
        user_display_name: this.auth.currentUser.displayName,
        quantity: 1,
      }
    },
    createUpdateOrderPayload(type, orderId) {
      return {
        item_id: this.item.id,
        menu_id: this.item.menu_id,
        user_id: this.auth.currentUser.uid,
        user_display_name: this.auth.currentUser.displayName,
        orderId: orderId,
        type: type,
      }
    },
  },
}
</script>

<style scoped>
.input-container {
  margin: 10px 0px;
  text-align: right;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
}

.amount-text {
  font-size: 2rem;
  font-weight: 500;
  min-width: 40px;
  text-align: center;
  color: rgb(var(--v-theme-on-surface-variant));
}

.amount-text-active {
  font-size: 2rem;
  font-weight: 600;
  min-width: 40px;
  text-align: center;
  color: rgb(var(--v-theme-success));
}

.minus-btn,
.plus-btn {
  flex-shrink: 0;
}
</style>
