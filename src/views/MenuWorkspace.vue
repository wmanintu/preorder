<template>
  <v-row class="fill-height flex-nowrap" no-gutters>
    <!-- Left: Menu List -->
    <v-col cols="12" md="4" class="pa-0 border-e d-flex flex-column">
      <v-list
        class="flex-grow-1 overflow-y-auto"
        style="min-height: 0; overflow-y: auto"
      >
        <v-list-item title="Menu">
          <template v-slot:append>
            <v-btn
              icon
              variant="text"
              size="small"
              @click="redirect('menu-form-create')"
              aria-label="Create menu"
            >
              <v-icon>mdi-plus</v-icon>
            </v-btn>
          </template>
        </v-list-item>
        <template v-if="menus.length">
          <v-list-item
            v-for="menu in menus"
            :key="menu.id"
            :active="menu.id === selectedMenuId"
            @click="selectMenu(menu.id)"
          >
            <div class="d-flex align-center justify-between">
              <span class="text-body-1 font-weight-medium">
                {{ menu.data?.title || 'Untitled Menu' }}
              </span>
            </div>
            <v-list-item-subtitle class="text-caption text-medium-emphasis">
              {{
                formatTimestamp(menu.data?.created_date || menu.data?.timestamp)
              }}
            </v-list-item-subtitle>
            <template v-slot:append>
              <v-chip
                v-if="menu.data.active !== undefined"
                :color="menu.data.active ? 'success' : ''"
                variant="tonal"
                size="x-small"
              >
                {{ menu.data.active ? 'Active' : 'Expired' }}
              </v-chip>
            </template>
          </v-list-item>
        </template>
        <template v-else>
          <v-list-item class="text-center text-medium-emphasis py-8">
            No menus yet
          </v-list-item>
        </template>
      </v-list>
    </v-col>

    <!-- Right: Menu Detail -->
    <v-col cols="12" md class="pa-0 d-flex flex-column">
      <MenuDetail :id="selectedMenuId" v-if="selectedMenuId" />
      <div
        v-else
        class="d-flex align-center justify-center flex-grow-1 text-medium-emphasis"
      >
        <span>Select a menu to view details</span>
      </div>
    </v-col>
  </v-row>
</template>

<script>
import { mapGetters, mapActions } from 'vuex'
import MenuDetail from './MenuDetail/index.vue'

export default {
  name: 'MenuWorkspace',
  components: { MenuDetail },
  data() {
    return {
      selectedMenuId: null,
    }
  },
  computed: {
    ...mapGetters({
      menus: 'Menus/getMenus',
      loading: 'Menus/isLoading',
    }),
  },
  watch: {
    menus: {
      immediate: true,
      handler(menus) {
        if (menus && menus.length && !this.selectedMenuId) {
          // Select the latest menu by created_date or timestamp
          const sorted = [...menus].sort((a, b) => {
            const aTime =
              a.data?.created_date?.seconds || a.data?.timestamp?.seconds || 0
            const bTime =
              b.data?.created_date?.seconds || b.data?.timestamp?.seconds || 0
            return bTime - aTime
          })
          this.selectedMenuId = sorted[0]?.id
        }
      },
    },
  },
  created() {
    this.setMenusListener()
    document.body.style.overflow = 'hidden'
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
    selectMenu(menuId) {
      this.selectedMenuId = menuId
    },
    formatTimestamp(timestamp) {
      if (timestamp && timestamp.seconds) {
        const date = new Date(timestamp.seconds * 1000)
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      }
      return ''
    },
  },
}
</script>
