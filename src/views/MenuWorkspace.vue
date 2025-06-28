<template>
  <div>
    <v-navigation-drawer>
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
      <v-virtual-scroll
        v-if="!loading && menus.length"
        :items="menus"
        :onLoad="loadMoreMenus"
      >
        <template #default="{ item: menu }">
          <v-list-item
            :key="menu.id"
            :active="menu.id === selectedMenuId"
            @click="selectMenu(menu.id)"
          >
            <div
              class="d-flex align-center justify-between w-100 position-relative"
            >
              <span class="text-body-1 font-weight-medium">
                {{ menu.data?.title || 'Untitled Menu' }}
              </span>
            </div>
            <v-list-item-subtitle class="text-caption text-medium-emphasis">
              {{
                formatTimestamp(menu.data?.created_date || menu.data?.timestamp)
              }}
            </v-list-item-subtitle>
            <template #append>
              <v-chip
                v-if="menu.data.active !== undefined"
                :color="menu.data.active ? 'success' : ''"
                variant="tonal"
                size="x-small"
                style="z-index: 2"
              >
                {{ menu.data.active ? 'Active' : 'Expired' }}
              </v-chip>
            </template>
          </v-list-item>
        </template>
        <template #empty>
          <v-list-item class="text-center text-medium-emphasis py-8" />
        </template>
        <template #loading>
          <v-list-item class="text-center text-medium-emphasis py-4">
            Loading more menus...
          </v-list-item>
        </template>
      </v-virtual-scroll>
    </v-navigation-drawer>

    <!-- Right: Menu Detail -->
    <MenuDetail :id="selectedMenuId" v-if="selectedMenuId" />
    <div
      v-else
      class="d-flex align-center justify-center flex-grow-1 text-medium-emphasis"
    >
      <span>Select a menu to view details</span>
    </div>
  </div>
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
      page: 1,
      pageSize: 20,
      loadingMore: false,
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
    this.setMenusListener({ page: this.page, pageSize: this.pageSize })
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
    async loadMoreMenus({ done }) {
      if (this.loadingMore) return
      this.loadingMore = true
      this.page += 1
      await this.setMenusListener({
        page: this.page,
        pageSize: this.pageSize,
        append: true,
      })
      this.loadingMore = false
      done()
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
