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
          <v-chip
            v-if="menu.data?.active !== undefined"
            :color="menu.data.active ? 'success' : 'error'"
            size="small"
            variant="flat"
          >
            {{ menu.data.active ? 'Active' : 'Inactive' }}
          </v-chip>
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
      <div v-else class="flex-grow-1">
        <v-form
          ref="editForm"
          v-model="editFormValid"
          @submit.prevent="saveMenu"
        >
          <!-- Title Input -->
          <v-text-field
            v-model="editFormData.title"
            label="Menu Title"
            variant="outlined"
            density="comfortable"
            :rules="titleRules"
            :disabled="saving"
            required
            class="mb-3"
            prepend-inner-icon="mdi-format-title"
          />

          <!-- Description Input -->
          <v-textarea
            v-model="editFormData.description"
            label="Menu Description"
            variant="outlined"
            density="comfortable"
            :disabled="saving"
            rows="3"
            class="mb-3"
            prepend-inner-icon="mdi-text"
          />

          <!-- Action Buttons -->
          <div class="d-flex gap-2">
            <v-btn
              type="submit"
              color="primary"
              variant="flat"
              :loading="saving"
              :disabled="!editFormValid || saving"
              prepend-icon="mdi-check"
            >
              Save Changes
            </v-btn>
            <v-btn
              variant="outlined"
              :disabled="saving"
              prepend-icon="mdi-close"
              @click="cancelEdit"
            >
              Cancel
            </v-btn>
          </div>
        </v-form>
      </div>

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

export default {
  setup() {
    // Access route parameters directly using the Composition API
    const route = useRoute()
    return { route }
  },
  data() {
    return {
      editMode: false,
      editFormValid: false,
      saving: false,
      editFormData: {
        title: '',
        description: '',
      },
      // Validation rules
      titleRules: [
        v => !!v || 'Title is required',
        v => (v && v.length >= 2) || 'Title must be at least 2 characters',
        v => (v && v.length <= 100) || 'Title must be less than 100 characters',
      ],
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
      // Populate edit form with current menu data
      this.editFormData = {
        title: this.menu.data?.title || this.menu.data?.name || '',
        description: this.menu.data?.description || this.menu.data?.desc || '',
      }
      // Toggle edit mode
      this.editMode = true
    },

    cancelEdit() {
      // Reset form and exit edit mode
      this.editMode = false
      this.editFormData = {
        title: '',
        description: '',
      }
      // Reset form validation
      if (this.$refs.editForm) {
        this.$refs.editForm.resetValidation()
      }
    },

    async saveMenu() {
      if (!this.editFormValid || this.saving) return

      this.saving = true

      try {
        // Update menu with new data
        await this.updateMenu({
          id: this.menuId,
          data: {
            title: this.editFormData.title.trim(),
            description: this.editFormData.description.trim(),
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
