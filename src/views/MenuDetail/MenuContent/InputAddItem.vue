<template>
  <div>
    <v-form
      ref="form"
      v-model="formValid"
      @submit.prevent="handleSubmit"
      class="mb-4"
    >
      <v-text-field
        v-model="formData.name"
        label="Add new item"
        variant="outlined"
        density="comfortable"
        :disabled="isLoading || !isMenuActive"
        :error-messages="inputErrorMessage"
        required
        :placeholder="
          isMenuActive
            ? 'Enter item name...'
            : 'Menu is inactive - cannot add items'
        "
      >
        <template #append>
          <v-btn
            type="submit"
            :loading="isLoading"
            :disabled="isLoading || !isMenuActive"
            icon="mdi-plus"
            @click="handleSubmit"
          />
        </template>
      </v-text-field>
    </v-form>

    <!-- Menu Inactive Warning -->
    <v-alert
      v-if="!isMenuActive"
      type="warning"
      variant="tonal"
      class="mb-3"
      icon="mdi-lock"
    >
      This menu is currently inactive. Items cannot be added or modified.
    </v-alert>

    <!-- Success Messages -->
    <v-alert
      v-if="successMessage"
      type="success"
      variant="tonal"
      closable
      class="mb-3"
      @click:close="successMessage = ''"
    >
      {{ successMessage }}
    </v-alert>
  </div>
</template>

<script>
import { mapActions, mapState, mapGetters } from 'vuex'

export default {
  name: 'InputAddItem',

  props: {
    menuId: {
      type: String,
      required: true,
    },
  },

  data() {
    return {
      formValid: false,
      isLoading: false,
      successMessage: '',
      inputErrorMessage: '',

      formData: {
        name: '',
      },
    }
  },

  computed: {
    ...mapState('Users', ['user']),
    ...mapGetters('Menus', ['getMenu']),

    currentUser() {
      return this.user
    },

    currentMenu() {
      return this.getMenu
    },

    isMenuActive() {
      // Check if current menu is active
      return this.currentMenu?.data?.active === true
    },
  },

  methods: {
    ...mapActions('Items', ['createItem']),

    async handleSubmit() {
      if (this.isLoading || !this.isMenuActive) return

      // Check menu is still active before proceeding
      if (!this.isMenuActive) {
        this.inputErrorMessage = 'Cannot add items to an inactive menu'
        return
      }

      // Manual validation
      const name = this.formData.name.trim()

      if (!name) {
        this.inputErrorMessage = 'Item name is required'
        return
      }

      if (name.length < 2) {
        this.inputErrorMessage = 'Name must be at least 2 characters'
        return
      }

      if (name.length > 50) {
        this.inputErrorMessage = 'Name must be less than 50 characters'
        return
      }

      if (!/^[a-zA-Z0-9\s\-'.,&()]+$/.test(name)) {
        this.inputErrorMessage = 'Name contains invalid characters'
        return
      }

      // Validate user is logged in
      if (!this.currentUser?.uid) {
        this.inputErrorMessage = 'You must be logged in to add items'
        return
      }

      this.isLoading = true
      this.inputErrorMessage = ''
      this.successMessage = ''

      try {
        // Prepare item data
        const itemData = {
          name: this.formData.name.trim(),
          menu_id: this.menuId,
          active: true,
          created_by: this.currentUser.uid,
          created_date: new Date(),
        }

        // Create the item
        const result = await this.createItem(itemData)

        console.log('Item created successfully:', result)

        // Show success message
        this.successMessage = `"${itemData.name}" has been added to the menu!`

        // Reset form
        this.resetForm()

        // Emit success event
        this.$emit('item-created', {
          itemId: result.id,
          itemName: itemData.name,
        })
      } catch (error) {
        console.error('Error creating item:', error)
        this.inputErrorMessage =
          error.message || 'Failed to create item. Please try again.'
      } finally {
        this.isLoading = false
      }
    },

    resetForm() {
      this.formData = {
        name: '',
      }

      // Reset form validation
      if (this.$refs.form) {
        this.$refs.form.reset()
        this.$refs.form.resetValidation()
      }
    },

    clearMessages() {
      this.successMessage = ''
      this.inputErrorMessage = ''
    },
  },

  watch: {
    // Clear messages when user starts typing
    'formData.name'() {
      this.clearMessages()
    },
  },
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
