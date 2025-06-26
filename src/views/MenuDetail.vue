<template>
  <v-container>
    <v-row class="mb-4">
      <v-col>
        <v-btn
          @click="backMainMenu"
          variant="text"
          prepend-icon="mdi-arrow-left"
        >
          Back
        </v-btn>
      </v-col>
    </v-row>

    <!-- Skeleton Loading -->
    <v-row v-if="loading" class="mb-6">
      <v-col>
        <div class="d-flex justify-between align-start mb-4">
          <div class="flex-grow-1">
            <!-- Title Skeleton -->
            <div class="mb-4">
              <v-skeleton-loader
                type="heading"
                height="60"
                width="60%"
                class="mb-0"
              />
            </div>

            <!-- Description Skeleton -->
            <div class="mb-4">
              <v-skeleton-loader type="paragraph@2" class="mb-0" />
            </div>

            <!-- Date Skeleton -->
            <div class="d-flex align-center">
              <v-skeleton-loader type="chip" width="180" class="mb-0" />
            </div>
          </div>

          <!-- Action Buttons Skeleton -->
          <div class="d-flex gap-2 ml-4">
            <v-skeleton-loader
              type="button"
              width="40"
              height="40"
              class="mb-0"
            />
            <v-skeleton-loader
              type="button"
              width="40"
              height="40"
              class="mb-0"
            />
          </div>
        </div>

        <v-skeleton-loader type="divider" class="mb-6" />
      </v-col>
    </v-row>

    <!-- Page Header (Actual Content) -->
    <v-row v-else class="mb-6">
      <v-col>
        <div class="d-flex justify-between align-start mb-4">
          <div class="flex-grow-1">
            <div class="d-flex align-center gap-3 mb-2">
              <h1 class="text-h3 font-weight-bold">
                {{ menu.data?.title || menu.data?.name || 'Untitled Menu' }}
              </h1>
              <v-chip
                v-if="menu.data?.active !== undefined"
                :color="menu.data.active ? 'success' : 'error'"
                size="small"
                variant="flat"
              >
                {{ menu.data.active ? 'Active' : 'Inactive' }}
              </v-chip>
            </div>

            <p
              v-if="menu.data?.description || menu.data?.desc"
              class="text-h6 text-medium-emphasis mb-3"
            >
              {{ menu.data.description || menu.data.desc }}
            </p>
            <p v-else class="text-body-1 text-disabled font-italic mb-3">
              No description provided
            </p>

            <div class="d-flex align-center text-body-2 text-medium-emphasis">
              <v-icon size="small" class="mr-2">mdi-clock-outline</v-icon>
              <span
                >Created
                {{
                  formatTimestamp(
                    menu.data?.created_date || menu.data?.timestamp
                  )
                }}</span
              >
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="d-flex ga-1 ml-4">
            <v-tooltip text="Edit menu" location="bottom">
              <template v-slot:activator="{ props }">
                <v-btn
                  v-bind="props"
                  variant="text"
                  icon="mdi-pencil"
                  size="small"
                  class="text-medium-emphasis"
                  @click="editMenu"
                ></v-btn>
              </template>
            </v-tooltip>

            <v-tooltip text="Delete menu" location="bottom">
              <template v-slot:activator="{ props }">
                <v-btn
                  v-bind="props"
                  variant="text"
                  icon="mdi-delete"
                  size="small"
                  class="text-medium-emphasis"
                  @click="deleteMenu"
                ></v-btn>
              </template>
            </v-tooltip>
          </div>
        </div>

        <v-divider class="mb-6"></v-divider>
      </v-col>
    </v-row>

    <!-- Skeleton for Item Input -->
    <v-row v-if="loading" class="mb-4">
      <v-col>
        <v-skeleton-loader type="text-field" class="mb-0" />
      </v-col>
    </v-row>

    <v-row v-else class="mb-4">
      <v-col>
        <v-text-field
          :disabled="isDisable"
          placeholder="Add item here"
          v-model="inputItem"
          @keyup.enter="handleAddInput"
          clearable
          variant="outlined"
        >
          <template v-slot:append-inner>
            <v-btn
              :disabled="isDisable"
              @click="handleAddInput"
              icon="mdi-plus"
              size="small"
              variant="text"
            ></v-btn>
          </template>
        </v-text-field>
      </v-col>
    </v-row>

    <!-- Skeleton for Tabs -->
    <v-tabs v-if="loading" v-model="activeName">
      <v-tab value="first">Main</v-tab>
      <v-tab value="second">Detail 1</v-tab>
      <v-tab value="third">Detail 2</v-tab>
    </v-tabs>

    <v-tabs-window v-if="loading" v-model="activeName">
      <v-tabs-window-item value="first">
        <v-row v-for="i in 3" :key="`skeleton-item-${i}`" class="mb-4">
          <v-col cols="12" md="6">
            <v-skeleton-loader type="card" class="mb-2" />
            <v-skeleton-loader type="text" width="60%" />
          </v-col>
          <v-col cols="12" md="6">
            <v-skeleton-loader type="list-item-two-line" />
          </v-col>
        </v-row>
      </v-tabs-window-item>
    </v-tabs-window>

    <!-- Actual Tabs -->
    <v-tabs v-else v-model="activeName">
      <v-tab value="first">Main</v-tab>
      <v-tab value="second">Detail 1</v-tab>
      <v-tab value="third">Detail 2</v-tab>
    </v-tabs>

    <v-tabs-window v-if="!loading" v-model="activeName">
      <v-tabs-window-item value="first">
        <v-row v-for="(item, index) in items" :key="index" class="mb-2">
          <v-col cols="12" md="6">
            <Item :item="item" />
            <div class="consumer-names mt-2">
              <span
                class="consumer-name"
                v-for="(consumer, cindex) in item.consumers"
                :key="cindex"
              >
                {{ consumer.user_display_name
                }}<span v-if="cindex !== item.consumers.length - 1">, </span>
              </span>
            </div>
          </v-col>
          <v-col cols="12" md="6">
            <AmountInput :item="item" :index="index" />
          </v-col>
        </v-row>
      </v-tabs-window-item>

      <v-tabs-window-item value="second">
        <ItemAmount
          v-for="(item, iIndex) in itemAmount"
          :key="iIndex"
          :item="item"
        />
      </v-tabs-window-item>

      <v-tabs-window-item value="third">
        <ConsumerAmount
          v-for="(consumer, cIndex) in consumers"
          :key="cIndex"
          :consumer="consumer"
        />
      </v-tabs-window-item>
    </v-tabs-window>
  </v-container>
</template>

<script>
import Item from '../components/Item.vue'
import AmountInput from '../components/AmountInput.vue'
import ItemAmount from '../components/ItemAmount.vue'
import ConsumerAmount from '../components/ConsumerAmount.vue'
import { mapGetters, mapActions } from 'vuex'

export default {
  components: {
    Item,
    AmountInput,
    ItemAmount,
    ConsumerAmount,
  },
  props: ['id'], // Menu ID from route params
  data() {
    return {
      inputItem: '',
      isDisable: false,
      activeName: 'first',
    }
  },
  computed: {
    ...mapGetters({
      menu: 'Menus/getMenu',
      items: 'Items/getItems',
      itemAmount: 'Items/getItemAmount',
      orders: 'Orders/getOrders',
      loading: 'Menus/isLoading',
    }),
    consumers() {
      // Calculate consumers from orders
      // This is a placeholder - implement the actual consumer calculation logic
      return this.orders ? Object.values(this.orders) : []
    },
  },
  created() {
    this.setMenuListener(this.id)
    this.setItemsListener(this.id)
    this.getOrders(this.id)
  },
  beforeUnmount() {
    // Clear listeners when component unmounts to prevent memory leaks
    this.clearMenuListeners()
    this.clearItemListeners()
    this.clearOrderListeners()
  },
  methods: {
    ...mapActions({
      setMenuListener: 'Menus/setMenuListener',
      clearMenuListeners: 'Menus/clearListeners',
      createItem: 'Items/createItem',
      setItemsListener: 'Items/setItemsListener',
      clearItemListeners: 'Items/clearListeners',
      getOrders: 'Orders/getOrders',
      clearOrderListeners: 'Orders/clearListeners',
    }),
    backMainMenu() {
      this.$router.push({ name: 'menu-list' })
    },
    editMenu() {
      this.$router.push({
        name: 'menu-form-edit',
        params: { id: this.menu.id },
      })
    },
    deleteMenu() {
      // TODO: Implement delete confirmation dialog
      console.log('Delete menu:', this.menu.id)
    },
    async handleAddInput() {
      this.isDisable = true
      if (this.inputItem && this.isDisable) {
        let payload = {
          menu_id: this.menu.id,
          item_name: this.inputItem,
        }
        try {
          const response = await this.createItem(payload)
          console.log('Item created:', response)
          this.inputItem = ''
          // Use Vuetify's snackbar for success message
          this.$toast.success('Item added successfully')
          this.isDisable = false
        } catch (error) {
          // Use Vuetify's snackbar for error message
          this.$toast.error('Failed to add item')
          this.isDisable = false
        }
      }
    },
    formatTimestamp(timestamp) {
      if (timestamp && timestamp.seconds) {
        return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      }
      return 'Unknown'
    },
  },
}
</script>

<style scoped></style>
