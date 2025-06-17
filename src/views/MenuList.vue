<template>
  <v-container>
    <v-row class="mb-4">
      <v-col class="text-right">
        <v-btn
          color="primary"
          @click="redirect('menu-form')"
          icon="mdi-plus"
          size="large"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col
        v-for="(menu, index) in menus"
        :key="index"
        cols="12"
        sm="6"
        md="4"
        lg="3"
      >
        <MenuCard :menu="menu" />
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import MenuCard from '../components/Menu.vue'
import { mapGetters, mapActions } from 'vuex'

export default {
  components: {
    MenuCard,
  },
  data() {
    return {
      inputItem: '',
      isDisable: false,
    }
  },
  computed: {
    ...mapGetters({
      menus: 'Menus/getMenus',
    }),
  },
  created() {
    this.setMenusListener()
  },
  beforeUnmount() {
    this.unsubMenusListener()
  },
  methods: {
    ...mapActions({
      setMenusListener: 'Menus/setMenusListener',
      unsubMenusListener: 'Menus/unsubMenusListener',
    }),
    redirect(routeName) {
      this.$router.push({ name: routeName })
    },
  },
}
</script>
