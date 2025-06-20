<template>
  <v-row class="mb-4">
    <v-col cols="12">
      <div class="pa-4">
        <div class="d-flex justify-between align-center">
          <div class="flex-grow-1">
            <h4 class="text-h4 mb-2">{{ item.name }}</h4>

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
            :user-display-name="currentUser.displayName || currentUser.email"
            :user-email="currentUser.email"
            :quantity="item.quantity"
          />

          <!-- Show login message if no user -->
          <div v-else class="text-body-2 text-medium-emphasis">
            Login to order
          </div>
        </div>

        <!-- Users who ordered this item -->
        <div
          v-if="item.usersWhoOrdered && item.usersWhoOrdered.length > 0"
          class="mt-4"
        >
          <!-- <h6 class="text-h6 mb-3 text-medium-emphasis">
            <v-icon size="small" class="mr-2">mdi-account-group</v-icon>
            Orders
          </h6> -->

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
    </v-col>
  </v-row>
</template>

<script>
import QuantityControls from '@/components/QuantityControls.vue'

export default {
  name: 'Item',

  components: {
    QuantityControls,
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
  },
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
