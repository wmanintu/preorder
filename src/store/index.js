import { createStore } from "vuex";
import MenuModule from "./modules/menu";
import ItemModule from "./modules/item";
import ConsumerModule from "./modules/consumers";
import UserModule from "./modules/user";

const store = createStore({
  modules: {
    Menus: MenuModule,
    Items: ItemModule,
    Consumers: ConsumerModule,
    Users: UserModule,
  },
});

export default store;
