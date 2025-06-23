<template>
  <div>
    <!-- Skeleton loading for menu info -->
    <div v-if="menuLoading" class="d-flex justify-between align-start mb-4">
      <div class="flex-grow-1">
        <v-skeleton-loader
          type="heading"
          height="60"
          width="60%"
          class="mb-4"
        />

        <v-skeleton-loader type="paragraph@1" class="mb-4" />

        <v-skeleton-loader type="text" width="180" class="mb-0" />
      </div>
    </div>

    <!-- Actual menu content when loaded -->
    <div v-else class="d-flex justify-between align-start mb-4">
      <!-- View Mode -->
      <div v-if="!editMode" class="flex-grow-1">
        <div class="d-flex align-center gap-3 mb-2">
          <h1 class="text-h3 font-weight-bold">
            {{ menu.data?.title || menu.data?.name || 'Untitled Menu' }}
          </h1>
        </div>

        <p
          v-if="menu.data?.description || menu.data?.desc"
          class="text-h6 text-medium-emphasis mb-3"
        >
          {{ menu.data.description || menu.data.desc }}
        </p>
        <p v-else class="text-body-1 text-disabled font-italic mb-3">
          No description provided
        </p>

        <div class="d-flex align-center text-body-2 text-medium-emphasis">
          <v-icon size="small" class="mr-2">mdi-clock-outline</v-icon>
          <span
            >Created
            {{
              formatTimestamp(menu.data?.created_date || menu.data?.timestamp)
            }}</span
          >
        </div>
      </div>

      <!-- Edit Mode -->
      <MenuEditForm
        v-if="editMode"
        :menu="menu"
        :loading="saving"
        @save="saveMenu"
        @cancel="cancelEdit"
      />

      <!-- Action Menu -->
      <div v-if="!editMode" class="ml-4">
        <v-menu>
          <template v-slot:activator="{ props }">
            <v-btn
              v-bind="props"
              variant="text"
              icon="mdi-dots-vertical"
              size="small"
              class="text-medium-emphasis"
            />
          </template>
          <v-list>
            <v-list-item
              prepend-icon="mdi-pencil"
              title="Edit menu"
              @click="editMenu"
            />
            <v-list-item
              prepend-icon="mdi-eye-off"
              title="Deactivate menu"
              @click="deleteMenu"
            />
          </v-list>
        </v-menu>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import { useRoute } from 'vue-router'
import MenuEditForm from '../../components/MenuEditForm.vue'

export default {
  components: {
    MenuEditForm,
  },
  setup() {
    // Access route parameters directly using the Composition API
    const route = useRoute()
    return { route }
  },
  data() {
    return {
      editMode: false,
      saving: false,
    }
  },
  computed: {
    ...mapState('Menus', ['menu']),
    ...mapState({
      menuLoading: state => state.Menus.menuLoading,
    }),
    menuId() {
      return this.$route.params.id
    },
  },
  created() {
    // Initialize menu listener when component is created
    if (this.menuId) {
      this.setMenuListener(this.menuId)
    }
  },
  beforeUnmount() {
    // Clean up menu listener when component is unmounted
    this.unsubMenuListener()
    // Clear menu state
    this.clearMenu()
  },
  methods: {
    ...mapActions({
      setMenuListener: 'Menus/setMenuListener',
      unsubMenuListener: 'Menus/unsubMenuListener',
      clearMenu: 'Menus/clearMenu',
      updateMenu: 'Menus/updateMenu',
    }),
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
    editMenu() {
      // Toggle edit mode
      this.editMode = true
    },

    cancelEdit() {
      // Exit edit mode
      this.editMode = false
    },

    async saveMenu(formData) {
      this.saving = true

      try {
        // Update menu with new data
        await this.updateMenu({
          id: this.menuId,
          data: {
            title: formData.title,
            description: formData.description,
            active: this.menu.data?.active, // Preserve current active status
          },
        })

        // Exit edit mode
        this.editMode = false

        // Optional: Show success message
        this.$emit('menu-updated', this.menuId)
      } catch (error) {
        console.error('Error updating menu:', error)
        // Optional: Show error message
        this.$emit('error', 'Failed to update menu')
      } finally {
        this.saving = false
      }
    },
    async deleteMenu() {
      try {
        // Update menu active status to false instead of deleting
        await this.updateMenu({
          id: this.menuId,
          data: {
            active: false,
            deactivated_date: new Date(),
          },
        })

        // Redirect to menu list page after successful deactivation
        this.$router.push({ name: 'menu-list' })

        // Optional: Show success message or emit event
        this.$emit('menu-deactivated', this.menuId)
      } catch (error) {
        console.error('Error deactivating menu:', error)
        // Optional: Show error message
        this.$emit('error', 'Failed to deactivate menu')
      }
    },
  },
}
</script>

<style lang="scss" scoped></style>
