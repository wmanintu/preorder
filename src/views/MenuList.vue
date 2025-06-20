<template>
  <v-container>
    <v-row class="mb-4">
      <v-col class="text-right">
        <v-btn
          color="primary"
          @click="redirect('menu-form-create')"
          icon="mdi-plus"
          size="large"
        />
      </v-col>
    </v-row>

    <!-- Skeleton Loading -->
    <v-row v-if="loading">
      <v-col
        v-for="n in 8"
        :key="`skeleton-${n}`"
        cols="12"
        sm="6"
        md="4"
        lg="3"
      >
        <v-card>
          <!-- Menu Title Skeleton -->
          <div class="pa-4 pb-2">
            <v-skeleton-loader type="heading" class="mb-0" />
          </div>

          <!-- Menu Description Skeleton -->
          <div class="px-4 py-2 flex-grow-1">
            <v-skeleton-loader type="paragraph@1" class="mb-0" />
          </div>

          <!-- Timestamp Skeleton -->
          <div class="pa-4 pt-0 d-flex justify-end">
            <v-skeleton-loader type="text" width="170" class="mb-0" />
          </div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-row v-else-if="!loading && menus.length === 0" justify="center">
      <v-col cols="12" sm="8" md="6" class="text-center py-12">
        <v-icon
          icon="mdi-silverware-fork-knife"
          size="80"
          color="primary"
          class="mb-4"
        ></v-icon>

        <h2 class="text-h4 font-weight-bold mb-3">No Menus Yet</h2>

        <p class="text-body-1 text-medium-emphasis">
          Get started by creating your first menu. You can add items, manage
          orders, and track everything in real-time.
        </p>
      </v-col>
    </v-row>

    <!-- Actual Menu Cards -->
    <v-row v-else-if="!loading && menus.length > 0">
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
import MenuCard from '../components/MenuCard.vue'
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
      loading: 'Menus/isLoading',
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
