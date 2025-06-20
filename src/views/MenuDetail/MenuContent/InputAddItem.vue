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
        :rules="nameRules"
        :disabled="loading"
        required
        placeholder="Enter item name..."
      >
        <template #append>
          <v-btn
            type="submit"
            :loading="loading"
            :disabled="!formValid || loading"
            icon="mdi-plus"
            @click="handleSubmit"
          />
        </template>
      </v-text-field>
    </v-form>

    <!-- Success/Error Messages -->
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

    <v-alert
      v-if="errorMessage"
      type="error"
      variant="tonal"
      closable
      class="mb-3"
      @click:close="errorMessage = ''"
    >
      {{ errorMessage }}
    </v-alert>
  </div>
</template>

<script>
import { mapActions, mapState } from 'vuex'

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
      loading: false,
      successMessage: '',
      errorMessage: '',

      formData: {
        name: '',
      },

      // Validation rules
      nameRules: [
        v => !!v || 'Item name is required',
        v => (v && v.length >= 2) || 'Name must be at least 2 characters',
        v => (v && v.length <= 50) || 'Name must be less than 50 characters',
        v =>
          /^[a-zA-Z0-9\s\-'.,&()]+$/.test(v) ||
          'Name contains invalid characters',
      ],
    }
  },

  computed: {
    ...mapState('Users', ['user']),

    currentUser() {
      return this.user
    },
  },

  methods: {
    ...mapActions('Items', ['createItem']),

    async handleSubmit() {
      if (!this.formValid || this.loading) return

      // Validate user is logged in
      if (!this.currentUser?.uid) {
        this.errorMessage = 'You must be logged in to add items'
        return
      }

      this.loading = true
      this.errorMessage = ''
      this.successMessage = ''

      try {
        // Prepare item data
        const itemData = {
          name: this.formData.name.trim(),
          menu_id: this.menuId,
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
        this.errorMessage =
          error.message || 'Failed to create item. Please try again.'
      } finally {
        this.loading = false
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
      this.errorMessage = ''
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
