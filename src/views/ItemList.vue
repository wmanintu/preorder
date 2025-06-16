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

    <Menu :menu="menu" />

    <v-row class="mb-4">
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

    <v-tabs v-model="activeName">
      <v-tab value="first">Main</v-tab>
      <v-tab value="second">Detail 1</v-tab>
      <v-tab value="third">Detail 2</v-tab>
    </v-tabs>

    <v-tabs-window v-model="activeName">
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
import Menu from "../components/Menu.vue";
import Item from "../components/Item.vue";
import AmountInput from "../components/AmountInput.vue";
import ItemAmount from "../components/ItemAmount.vue";
import ConsumerAmount from "../components/ConsumerAmount.vue";
import { mapGetters, mapActions } from "vuex";

export default {
  components: {
    Menu,
    Item,
    AmountInput,
    ItemAmount,
    ConsumerAmount,
  },
  props: ["menuId"],
  data() {
    return {
      inputItem: "",
      isDisable: false,
      activeName: "first",
    };
  },
  computed: {
    ...mapGetters({
      menu: "Menus/getMenu",
      items: "Items/getItems",
      itemAmount: "Items/getItemAmount",
      consumers: "Consumers/getConsumers",
    }),
  },
  created() {
    this.setMenuListener(this.menuId);
    this.setItemsListener(this.menuId);
    this.getConsumers(this.menuId);
  },
  beforeUnmount() {
    this.unsubMenuListener();
    this.unsubItemsListener();
    this.unsubConsumersListener();
    this.unsubConsumersItemListener();
  },
  methods: {
    ...mapActions({
      setMenuListener: "Menus/setMenuListener",
      unsubMenuListener: "Menus/unsubMenuListener",
      createItem: "Items/createItem",
      setItemsListener: "Items/setItemsListener",
      unsubItemsListener: "Items/unsubItemsListener",
      getConsumers: "Consumers/getConsumers",
      unsubConsumersListener: "Consumers/unsubConsumersListener",
      unsubConsumersItemListener: "Consumers/unsubConsumersItemListener",
    }),
    backMainMenu() {
      this.$router.push({ name: "menu-list" });
    },
    redirect(routeName) {
      this.$router.push({ name: routeName });
    },
    async handleAddInput() {
      this.isDisable = true;
      if (this.inputItem && this.isDisable) {
        let payload = {
          menu_id: this.menu.id,
          consumers: {},
          item_name: this.inputItem,
        };
        try {
          const response = await this.createItem(payload);
          console.log("Item created:", response);
          this.inputItem = "";
          // Use Vuetify's snackbar for success message
          this.$toast.success("Item added successfully");
          this.isDisable = false;
        } catch (error) {
          // Use Vuetify's snackbar for error message
          this.$toast.error("Failed to add item");
          this.isDisable = false;
        }
      }
    },
  },
};
</script>

<style scoped>
.consumer-names {
  min-height: 20px;
}

.consumer-name {
  font-size: 12px;
  font-style: italic;
  color: rgb(var(--v-theme-on-surface-variant));
}

/* Vuetify-compatible hover effects */
.v-card:hover {
  box-shadow: 0 4px 8px 0 rgba(0, 0, 0, 0.2), 0 6px 20px 0 rgba(0, 0, 0, 0.19);
}
</style>
