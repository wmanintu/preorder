import { createStore } from 'vuex'
import MenuModule from './modules/menu'
import ItemModule from './modules/item'
import OrderModule from './modules/order'
import UserModule from './modules/user'

const store = createStore({
  modules: {
    Menus: MenuModule,
    Items: ItemModule,
    Orders: OrderModule,
    Users: UserModule,
  },
})

export default store
