<template>
  <div class="flex-grow-1">
    <v-form
      ref="editForm"
      @submit.prevent="handleSubmit"
      class="d-flex align-center ga-3"
    >
      <v-text-field
        v-model="formData.name"
        label="Item Name"
        variant="outlined"
        density="comfortable"
        :error-messages="nameErrorMessage"
        :disabled="loading"
        required
        class="flex-grow-1"
        hide-details="auto"
      />
      <div class="d-flex align-center ga-2" style="flex-shrink: 0">
        <v-btn
          type="submit"
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading"
          icon="mdi-check"
          size="small"
        />
        <v-btn
          color="grey"
          variant="outlined"
          :disabled="loading"
          icon="mdi-close"
          size="small"
          @click="handleCancel"
        />
      </div>
    </v-form>
  </div>
</template>

<script>
import { mapActions } from 'vuex'

export default {
  name: 'ItemEditForm',

  props: {
    item: {
      type: Object,
      required: true,
    },
    menuId: {
      type: String,
      required: true,
    },
  },

  emits: ['saved', 'cancelled'],

  data() {
    return {
      loading: false,
      nameErrorMessage: '',
      formData: {
        name: '',
      },
    }
  },

  watch: {
    // Watch for item prop changes to update form data
    item: {
      handler(newItem) {
        if (newItem && newItem.name) {
          this.formData = {
            name: newItem.name || '',
          }
        }
      },
      immediate: true,
    },

    // Clear error message when user starts typing
    'formData.name'() {
      this.nameErrorMessage = ''
    },
  },
  methods: {
    ...mapActions('Items', ['updateItem']),

    async handleSubmit() {
      if (this.loading) return

      // Manual validation
      const name = this.formData.name.trim()

      if (!name) {
        this.nameErrorMessage = 'Item name is required'
        return
      }

      if (name.length < 2) {
        this.nameErrorMessage = 'Name must be at least 2 characters'
        return
      }

      if (name.length > 50) {
        this.nameErrorMessage = 'Name must be less than 50 characters'
        return
      }

      if (!/^[a-zA-Z0-9\s\-'.,&()]+$/.test(name)) {
        this.nameErrorMessage = 'Name contains invalid characters'
        return
      }

      this.loading = true

      try {
        // Update item with new data
        await this.updateItem({
          id: this.item.id,
          data: {
            name: name,
            updated_date: new Date(),
          },
        })

        // Emit saved event with updated data
        this.$emit('saved', {
          itemId: this.item.id,
          itemName: name,
        })
      } catch (error) {
        console.error('Error updating item:', error)
        this.nameErrorMessage =
          error.message || 'Failed to update item. Please try again.'
      } finally {
        this.loading = false
      }
    },

    handleCancel() {
      // Reset form
      this.resetForm()
      // Emit cancelled event
      this.$emit('cancelled')
    },

    resetForm() {
      this.formData = {
        name: '',
      }
      this.nameErrorMessage = ''

      // Reset form validation
      if (this.$refs.editForm) {
        this.$refs.editForm.reset()
        this.$refs.editForm.resetValidation()
      }
    },
  },
}
</script>

<style scoped>
/* Additional styles if needed */
</style>
