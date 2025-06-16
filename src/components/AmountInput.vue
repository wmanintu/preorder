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
import { mapActions } from "vuex";
import { auth } from "../config/firebase";

export default {
  props: ["item", "index"],
  data() {
    return {
      auth: auth,
      loading: false,
      lastAction: null,
    };
  },
  methods: {
    ...mapActions({
      updateConsumer: "Consumers/updateConsumer",
      createConsumer: "Consumers/createConsumer",
    }),
    async handleAmountInput(type) {
      this.loading = true;
      this.lastAction = type;

      try {
        let consumer = this.findExistingConsumer();
        if (consumer) {
          let updatePayload = this.createUpdateConsumerPayload(
            type,
            consumer.consumerId
          );
          await this.updateConsumer(updatePayload);
        } else {
          let createPayload = this.createNewConsumerPayload();
          await this.createConsumer(createPayload);
        }
      } catch (error) {
        console.error("Error updating amount:", error);
        this.$toast.error("Failed to update quantity. Please try again.");
      } finally {
        this.loading = false;
        this.lastAction = null;
      }
    },
    findExistingConsumer() {
      return this.item.consumers.find(
        (consumer) => consumer.user_id === this.auth.currentUser.uid
      );
    },
    createNewConsumerPayload() {
      return {
        item_id: this.item.id,
        menu_id: this.item.menu_id,
        user_id: this.auth.currentUser.uid,
        user_display_name: this.auth.currentUser.displayName,
        amount: 1,
      };
    },
    createUpdateConsumerPayload(type, consumerId) {
      return {
        item_id: this.item.id,
        menu_id: this.item.menu_id,
        user_id: this.auth.currentUser.uid,
        user_display_name: this.auth.currentUser.displayName,
        consumerId: consumerId,
        type: type,
      };
    },
  },
};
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
