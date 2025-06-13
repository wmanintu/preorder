import { createRouter, createWebHistory } from "vue-router";
import Login from "../views/Login.vue";
import MenuList from "../views/MenuList.vue";
import MenuForm from "../views/MenuForm.vue";
import ItemList from "../views/ItemList.vue";
import NotFound from "../views/NotFound.vue";

const routes = [
  {
    path: "/",
    name: "login",
    component: Login,
  },
  {
    path: "/menu-list",
    name: "menu-list",
    component: MenuList,
  },
  {
    path: "/item-list/:menuId?",
    name: "item-list",
    component: ItemList,
    props: true,
  },
  {
    path: "/menu-form",
    name: "menu-form",
    component: MenuForm,
  },
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: NotFound,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
