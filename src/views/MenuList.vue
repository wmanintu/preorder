<template>
  <v-container>
    <!-- Header Section -->
    <div class="d-flex justify-between align-start mb-6">
      <div class="flex-grow-1">
        <h1 class="text-h3 font-weight-bold mb-2">Menus</h1>
        <p class="text-h6 text-medium-emphasis mb-0">
          Manage your menus, add items, and track orders in real-time.
        </p>
      </div>
      <div class="ml-4">
        <v-btn
          color="primary"
          @click="redirect('menu-form-create')"
          prepend-icon="mdi-plus"
          size="large"
        >
          Create Menu
        </v-btn>
      </div>
    </div>

    <!-- Skeleton Loading -->
    <v-row v-if="loading">
      <v-col cols="12">
        <v-list lines="three">
          <v-list-item v-for="n in 6" :key="`skeleton-${n}`" class="px-0 py-4">
            <!-- <template v-slot:prepend>
              <v-skeleton-loader
                type="avatar"
                width="48"
                height="48"
                class="mr-4"
              />
            </template> -->

            <v-list-item-title class="mb-2">
              <v-skeleton-loader type="heading" width="60%" />
              <v-skeleton-loader type="chip" width="80" class="ml-3" />
            </v-list-item-title>

            <v-list-item-subtitle class="mb-3">
              <v-skeleton-loader type="paragraph@1" />
            </v-list-item-subtitle>

            <v-skeleton-loader type="text" width="180" />

            <template v-slot:append>
              <v-skeleton-loader type="button" width="40" height="40" />
            </template>
          </v-list-item>
        </v-list>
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

    <!-- Actual Menu List -->
    <v-row v-else-if="!loading && menus.length > 0">
      <v-col cols="12">
        <v-list lines="three">
          <template v-for="(menu, index) in menus" :key="menu.id">
            <v-list-item @click="goToMenuDetail(menu.id)" :ripple="true">
              <!-- <template v-slot:prepend>
                <v-avatar
                  color="primary"
                  variant="tonal"
                  size="48"
                  class="mr-4"
                >
                  <v-icon>mdi-silverware-fork-knife</v-icon>
                </v-avatar>
              </template> -->
              <v-chip
                v-if="menu.data.active !== undefined"
                :color="menu.data.active ? 'success' : 'error'"
                variant="tonal"
                size="small"
                :prepend-icon="menu.data.active ? 'mdi-check' : 'mdi-lock'"
              >
                {{ menu.data.active ? 'Active' : 'Expired' }}
              </v-chip>

              <v-list-item-title class="d-flex align-center gap-3 mb-2">
                <h3 class="text-h5 font-weight-bold">
                  {{ menu.data?.title || menu.data?.name || 'Untitled Menu' }}
                </h3>
              </v-list-item-title>

              <v-list-item-subtitle class="mb-3">
                <p
                  v-if="menu.data?.description || menu.data?.desc"
                  class="text-body-1 text-medium-emphasis"
                >
                  {{ menu.data.description || menu.data.desc }}
                </p>
                <p v-else class="text-body-2 text-disabled font-italic">
                  No description provided
                </p>
              </v-list-item-subtitle>

              <div class="d-flex align-center text-body-2 text-medium-emphasis">
                <v-icon size="small" class="mr-2">mdi-clock-outline</v-icon>
                <span>
                  Created
                  {{
                    formatTimestamp(
                      menu.data?.created_date || menu.data?.timestamp
                    )
                  }}
                </span>
              </div>

              <template v-slot:append>
                <v-btn
                  icon="mdi-chevron-right"
                  variant="text"
                  size="small"
                  class="text-medium-emphasis"
                />
              </template>
            </v-list-item>

            <v-divider
              v-if="index < menus.length - 1"
              :key="`divider-${index}`"
            />
          </template>
        </v-list>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapGetters, mapActions } from 'vuex'

export default {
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
    goToMenuDetail(menuId) {
      this.$router.push({
        name: 'menu-detail',
        params: { id: menuId },
      })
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
