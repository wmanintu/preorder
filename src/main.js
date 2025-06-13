import { createApp } from "vue";
import App from "./App.vue";
import router from "./config/router";
import store from "./store";

import ElementPlus from "element-plus";
import "element-plus/dist/index.css";

// Import Element Plus icons
import * as ElementPlusIconsVue from "@element-plus/icons-vue";

const app = createApp(App);

// Register all icons
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}

app.use(ElementPlus);
app.use(router);
app.use(store);

app.mount("#app");
