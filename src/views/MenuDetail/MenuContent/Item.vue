<template>
  <v-row class="mb-4">
    <v-col cols="12">
      <div>
        <!-- Edit Mode -->
        <ItemEditForm
          v-if="editMode"
          :item="item"
          :loading="saving"
          @save="saveItem"
          @cancel="cancelEdit"
        />

        <!-- View Mode -->
        <div v-else>
          <div class="d-flex justify-between align-center">
            <div class="flex-grow-1">
              <h4 class="text-h4 mb-2">{{ item.name }}</h4>

              <p class="text-body-2 text-medium-emphasis">
                Created: {{ formatDate(item.created_date) }}
              </p>
            </div>

            <!-- Quantity controls (only show in view mode) -->
            <div class="d-flex align-center ga-3">
              <QuantityControls
                v-if="currentUser"
                :item-id="item.id"
                :menu-id="menuId"
                :user-id="currentUser.uid"
                :user-display-name="
                  currentUser.displayName || currentUser.email
                "
                :user-email="currentUser.email"
                :quantity="item.quantity"
              />

              <!-- Show login message if no user -->
              <div v-else class="text-body-2 text-medium-emphasis">
                Login to order
              </div>

              <!-- Action Menu -->
              <v-menu v-if="currentUser">
                <template v-slot:activator="{ props }">
                  <v-btn
                    v-bind="props"
                    variant="text"
                    icon="mdi-dots-vertical"
                    size="small"
                    class="text-medium-emphasis"
                  />
                </template>
                <v-list>
                  <v-list-item
                    prepend-icon="mdi-pencil"
                    title="Edit item"
                    @click="editItem"
                  />
                  <v-list-item
                    prepend-icon="mdi-eye-off"
                    title="Deactivate item"
                    @click="handleDeleteItem"
                    class="text-error"
                  />
                </v-list>
              </v-menu>
            </div>
          </div>
          <!-- Users who ordered this item -->
          <div
            v-if="item.usersWhoOrdered && item.usersWhoOrdered.length > 0"
            class="mt-4"
          >
            <div class="d-flex flex-wrap ga-2">
              <template
                v-for="(user, index) in item.usersWhoOrdered"
                :key="user.user_id"
              >
                <span class="text-subtitle-2 font-italic font-weight-thin">
                  {{ user.user_display_name }}
                </span>
                <span
                  v-if="index < item.usersWhoOrdered.length - 1"
                  class="text-subtitle-2 font-weight-thin"
                >
                  ·
                </span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </v-col>
  </v-row>
</template>

<script>
import QuantityControls from '@/components/QuantityControls.vue'
import ItemEditForm from '@/components/ItemEditForm.vue'
import { mapActions } from 'vuex'

export default {
  name: 'Item',

  components: {
    QuantityControls,
    ItemEditForm,
  },

  props: {
    item: {
      type: Object,
      required: true,
    },
    menuId: {
      type: String,
      required: true,
    },
    currentUser: {
      type: Object,
      default: null,
    },
  },

  emits: ['item-updated', 'item-deleted'],

  data() {
    return {
      editMode: false,
      saving: false,
    }
  },

  computed: {
    totalOrderedQuantity() {
      if (!this.item.usersWhoOrdered) return 0
      return this.item.usersWhoOrdered.reduce(
        (total, user) => total + user.quantity,
        0
      )
    },
  },

  methods: {
    ...mapActions('Items', ['updateItem', 'deleteItem']),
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

    isCurrentUser(userId) {
      return this.currentUser?.uid === userId
    },

    editItem() {
      // Toggle edit mode
      this.editMode = true
    },

    cancelEdit() {
      // Exit edit mode
      this.editMode = false
    },

    async saveItem(formData) {
      this.saving = true

      try {
        // Update item with new data
        await this.updateItem({
          id: this.item.id,
          data: {
            name: formData.name,
            updated_date: new Date(),
          },
        })

        // Exit edit mode
        this.editMode = false

        // Emit success event
        this.$emit('item-updated', {
          itemId: this.item.id,
          itemName: formData.name,
        })
      } catch (error) {
        console.error('Error updating item:', error)
        // Handle error appropriately
        alert('Failed to update item. Please try again.')
      } finally {
        this.saving = false
      }
    },

    async handleDeleteItem() {
      // Show confirmation dialog
      if (
        !confirm(
          `Are you sure you want to deactivate "${this.item.name}"? This will also deactivate all orders for this item.`
        )
      ) {
        return
      }

      try {
        // Deactivate the item and its orders
        const result = await this.deleteItem(this.item.id)

        // Show success message with details
        const message =
          result.deactivatedOrdersCount > 0
            ? `Item deactivated and ${result.deactivatedOrdersCount} orders were also deactivated.`
            : 'Item deactivated successfully.'

        alert(message)

        // Emit delete event (keeping same event name for compatibility)
        this.$emit('item-deleted', {
          itemId: this.item.id,
          itemName: this.item.name,
          deactivatedOrdersCount: result.deactivatedOrdersCount,
        })
      } catch (error) {
        console.error('Error deactivating item:', error)
        // Could show error message to user
        alert('Failed to deactivate item. Please try again.')
      }
    },
  },
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
