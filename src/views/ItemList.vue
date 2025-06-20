<template>
  <v-container>
    <!-- Breadcrumb Navigation -->
    <v-row class="mb-4">
      <v-col>
        <v-breadcrumbs :items="breadcrumbs" class="pa-0">
          <template v-slot:prepend>
            <v-icon size="small">mdi-home</v-icon>
          </template>
          <template v-slot:item="{ item }">
            <v-breadcrumbs-item
              :to="item.to"
              :disabled="item.disabled"
              class="text-body-2"
            >
              {{ item.title }}
            </v-breadcrumbs-item>
          </template>
        </v-breadcrumbs>
      </v-col>
    </v-row>

    <!-- Page Header -->
    <v-row class="mb-6">
      <v-col>
        <div class="d-flex justify-between align-center">
          <div>
            <h1 class="text-h4 font-weight-bold mb-2">Menu Items</h1>
            <p class="text-body-1 text-medium-emphasis mb-0">
              Items for {{ menuName }}
            </p>
          </div>
          <v-btn
            color="primary"
            prepend-icon="mdi-plus"
            variant="elevated"
            size="large"
          >
            Add Item
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <!-- Items List -->
    <v-row>
      <v-col cols="12">
        <v-card elevation="1">
          <v-card-text class="pa-0">
            <v-list>
              <v-list-item
                v-for="(item, index) in items"
                :key="index"
                :title="item.name"
                :subtitle="item.description"
              >
                <template v-slot:prepend>
                  <v-avatar color="primary" class="mr-3">
                    <v-icon>mdi-food</v-icon>
                  </v-avatar>
                </template>
                <template v-slot:append>
                  <div class="text-h6 font-weight-bold text-primary">
                    ${{ item.price }}
                  </div>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-row v-if="items.length === 0">
      <v-col cols="12" class="text-center py-12">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">
          mdi-food-off
        </v-icon>
        <h3 class="text-h6 font-weight-medium mb-2 text-medium-emphasis">
          No items yet
        </h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Add your first item to this menu
        </p>
        <v-btn color="primary" variant="elevated"> Add First Item </v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
export default {
  props: ['id'],
  data() {
    return {
      menuName: 'Sample Menu', // This should be fetched based on menu ID
      items: [
        // Mock data - replace with actual data from store
        {
          name: 'Grilled Chicken',
          description: 'Tender grilled chicken with herbs',
          price: '15.99',
        },
        {
          name: 'Caesar Salad',
          description: 'Fresh romaine lettuce with caesar dressing',
          price: '12.50',
        },
      ],
    }
  },
  computed: {
    breadcrumbs() {
      return [
        {
          title: 'Menu List',
          to: { name: 'menu-list' },
          disabled: false,
        },
        {
          title: this.menuName,
          to: { name: 'menu-detail', params: { id: this.id } },
          disabled: false,
        },
        {
          title: 'Items',
          disabled: true,
        },
      ]
    },
  },
  created() {
    // Fetch menu details and items based on this.id
    console.log('Menu ID:', this.id)
  },
}
</script>
