<template>
  <v-row class="mb-4">
    <v-col cols="12">
      <div>
        <!-- Edit Mode -->
        <ItemEditForm
          v-if="editMode && isMenuActive"
          :item="item"
          :menu-id="menuId"
          @saved="handleItemSaved"
          @cancelled="handleEditCancelled"
        />

        <!-- Menu Inactive Warning (when in edit mode but menu becomes inactive) -->
        <v-alert
          v-else-if="editMode && !isMenuActive"
          type="warning"
          variant="tonal"
          class="mb-3"
          icon="mdi-lock"
        >
          <div class="d-flex justify-between align-center">
            <div>
              <strong>Menu is now inactive</strong>
              <p class="mb-0">
                Item editing has been disabled. Changes cannot be saved.
              </p>
            </div>
            <v-btn
              color="warning"
              variant="outlined"
              size="small"
              @click="handleEditCancelled"
            >
              Exit Edit Mode
            </v-btn>
          </div>
        </v-alert>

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
              <v-menu v-if="currentUser && isMenuActive">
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

              <!-- Disabled Action Menu (when menu is inactive) -->
              <v-tooltip
                v-else-if="currentUser && !isMenuActive"
                location="top"
              >
                <template v-slot:activator="{ props }">
                  <v-btn
                    v-bind="props"
                    variant="text"
                    icon="mdi-dots-vertical"
                    size="small"
                    disabled
                    class="text-medium-emphasis"
                  />
                </template>
                <span>Menu is inactive - items cannot be modified</span>
              </v-tooltip>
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

  <!-- Confirmation Dialog -->
  <v-dialog v-model="showDeleteDialog" max-width="500" persistent>
    <v-card>
      <v-card-title class="text-h5"> Deactivate Item </v-card-title>

      <v-card-text>
        Are you sure you want to deactivate "{{ item.name }}"? This will also
        deactivate all orders for this item.
      </v-card-text>

      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn
          color="grey"
          variant="text"
          @click="showDeleteDialog = false"
          :disabled="deletingItem"
        >
          Cancel
        </v-btn>
        <v-btn
          color="error"
          variant="flat"
          @click="confirmDeleteItem"
          :loading="deletingItem"
        >
          Deactivate
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import QuantityControls from '@/components/QuantityControls.vue'
import ItemEditForm from '@/components/ItemEditForm.vue'
import { mapActions, mapGetters } from 'vuex'
import { useToast } from 'vue-toastification'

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

  setup() {
    const toast = useToast()
    return { toast }
  },

  data() {
    return {
      editMode: false,
      showDeleteDialog: false,
      deletingItem: false,
    }
  },

  computed: {
    ...mapGetters('Menus', ['getMenu', 'isMenuActive']),

    totalOrderedQuantity() {
      if (!this.item.usersWhoOrdered) return 0
      return this.item.usersWhoOrdered.reduce(
        (total, user) => total + user.quantity,
        0
      )
    },

    currentMenu() {
      return this.getMenu
    },
  },

  methods: {
    ...mapActions('Items', ['deleteItem']),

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
      // Check if menu is active before allowing edit
      if (!this.isMenuActive) {
        this.showErrorMessage('Cannot edit items when menu is inactive')
        return
      }

      // Toggle edit mode
      this.editMode = true
    },

    handleEditCancelled() {
      // Exit edit mode when cancelled
      this.editMode = false
    },

    handleItemSaved(eventData) {
      // Exit edit mode and emit event to parent
      this.editMode = false
      this.$emit('item-updated', eventData)
    },

    handleItemDeleted(eventData) {
      // Emit delete event to parent (edit mode will be closed by item removal)
      this.$emit('item-deleted', eventData)
    },

    handleDeleteItem() {
      // Check if menu is active before allowing delete
      if (!this.isMenuActive) {
        this.showErrorMessage('Cannot deactivate items when menu is inactive')
        return
      }

      // Show confirmation dialog
      this.showDeleteDialog = true
    },

    async confirmDeleteItem() {
      this.deletingItem = true

      try {
        // Deactivate the item and its orders
        const result = await this.deleteItem(this.item.id)

        // Close dialog
        this.showDeleteDialog = false

        // Show success message with details
        const message =
          result.deactivatedOrdersCount > 0
            ? `Item deactivated and ${result.deactivatedOrdersCount} orders were also deactivated.`
            : 'Item deactivated successfully.'

        this.showSuccessMessage(message)

        // Emit delete event
        this.$emit('item-deleted', {
          itemId: this.item.id,
          itemName: this.item.name,
          deactivatedOrdersCount: result.deactivatedOrdersCount,
        })
      } catch (error) {
        console.error('Error deactivating item:', error)
        this.showErrorMessage('Failed to deactivate item. Please try again.')
      } finally {
        this.deletingItem = false
      }
    },

    showSuccessMessage(message) {
      this.toast.success(message)
    },

    showErrorMessage(message) {
      this.toast.error(message)
    },
  },
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
