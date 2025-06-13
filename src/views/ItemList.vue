<template>
  <div>
    <el-button :icon="ArrowLeft" @click="backMainMenu"></el-button>
    <Menu :menu="menu" />
    <el-input
      :disabled="isDisable"
      placeholder="Add item here"
      v-model="inputItem"
      @keyup.enter.native="handleAddInput"
      clearable
    >
      <el-button
        :disabled="isDisable"
        slot="append"
        :icon="Plus"
        @click.stop="handleAddInput"
      ></el-button>
    </el-input>
    <el-tabs v-model="activeName">
      <el-tab-pane label="Main" name="first">
        <div v-for="(item, index) in items" :key="index">
          <el-col>
            <el-col :span="12">
              <Item :item="item" />
              <div
                class="consumer-name"
                v-for="(consumer, cindex) in item.consumers"
                :key="cindex"
              >
                {{ consumer.user_display_name
                }}<span v-if="cindex !== item.consumers.length - 1">,</span>
              </div>
            </el-col>
            <el-col :span="12">
              <AmountInput
                @handleAmountInput="handleAmountInput"
                :item="item"
                :index="index"
              />
            </el-col>
          </el-col>
        </div>
      </el-tab-pane>
      <el-tab-pane label="Detail 1" name="second">
        <ItemAmount
          v-for="(item, iIndex) in itemAmount"
          :key="iIndex"
          :item="item"
        />
      </el-tab-pane>
      <el-tab-pane label="Detail 2" name="third">
        <ConsumerAmount
          v-for="(consumer, cIndex) in consumers"
          :key="cIndex"
          :consumer="consumer"
        />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import Menu from "../components/Menu.vue";
import Item from "../components/Item.vue";
import AmountInput from "../components/AmountInput.vue";
import ItemAmount from "../components/ItemAmount.vue";
import ConsumerAmount from "../components/ConsumerAmount.vue";
import { mapGetters, mapActions } from "vuex";
import { ArrowLeft, Plus } from "@element-plus/icons-vue";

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
      ArrowLeft,
      Plus,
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
    this.unsubConsumers();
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
      unsubConsumers: "Items/unsubConsumersListener",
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
    handleAmountInput(data) {
      switch (data.type) {
        case "add":
          this.updateItemQuantity({
            itemId: data.index,
            itemIndex: data.id,
            amount: 1,
          });
          break;
        case "subtract":
          this.updateItemQuantity({
            itemId: data.index,
            itemIndex: data.id,
            amount: 1,
          });
          break;
        default:
          this.updateItemQuantity({
            itemId: data.index,
            itemIndex: data.id,
            amount: 1,
          });
          break;
      }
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
          await this.createItem(payload);
          this.inputItem = "";
          this.$message.success("added");
          this.isDisable = false;
        } catch (error) {
          this.$message.error("add fail");
          this.isDisable = false;
        }
      }
    },
  },
};
</script>

<style scoped>
.card {
  padding: 20px;
  border: 1px solid #ebeef5;
  background-color: #fff;
  color: #303133;
  -webkit-transition: 0.3s;
  transition: 0.3s;
  border-radius: 4px;
  overflow: hidden;
}
.card:hover {
  cursor: pointer;
  background-color: grey;
}
.consumer-name {
  font-size: 12px;
  font-style: italic;
  display: inline;
}
</style>
