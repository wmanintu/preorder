<template>
  <div>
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

    <!-- Actual Tabs -->
    <v-tabs v-model="activeName">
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
  </div>
</template>

<script>
import Item from '@/components/Item.vue'
import AmountInput from '@/components/AmountInput.vue'
import ItemAmount from '@/components/ItemAmount.vue'
import ConsumerAmount from '@/components/ConsumerAmount.vue'
import { mapState, mapActions } from 'vuex'
import { useRoute } from 'vue-router'
import { ref } from 'vue'

export default {
  components: {
    Item,
    AmountInput,
    ItemAmount,
    ConsumerAmount,
  },
  setup() {
    // Access route parameters directly using the Composition API
    const route = useRoute()
    const activeName = ref('first')
    const inputItem = ref('')
    const isDisable = ref(false)

    return { route, activeName, inputItem, isDisable }
  },
  computed: {
    ...mapState('Menus', ['menu']),
    ...mapState('Items', ['items']),
    ...mapState({
      menuLoading: state => state.Menus.menuLoading,
      loading: state => state.Menus.loading, // Base loading on items availability
    }),
    menuId() {
      return this.$route.params.id
    },
  },
  created() {
    // Initialize menu and items listeners when component is created
    if (this.menuId) {
      this.setMenuListener(this.menuId)
      this.setItemsListener(this.menuId)
      this.getOrders(this.menuId)
    }
  },
  beforeUnmount() {
    // Clean up all listeners when component is unmounted
    this.unsubMenuListener()
    this.unsubItemsListener()
    this.unsubOrdersListener()
    // Clear menu state
    this.clearMenu()
  },
  methods: {
    ...mapActions({
      setMenuListener: 'Menus/setMenuListener',
      unsubMenuListener: 'Menus/unsubMenuListener',
      clearMenu: 'Menus/clearMenu',
      createItem: 'Items/createItem',
      setItemsListener: 'Items/setItemsListener',
      unsubItemsListener: 'Items/unsubItemsListener',
      getOrders: 'Orders/getOrders',
      unsubOrdersListener: 'Orders/unsubOrdersListener',
    }),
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
  },
}
</script>

<style lang="scss" scoped></style>
