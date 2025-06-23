<template>
  <div class="flex-grow-1">
    <v-form ref="editForm" v-model="formValid" @submit.prevent="handleSubmit">
      <!-- Title Input -->
      <v-text-field
        v-model="formData.title"
        label="Menu Title"
        variant="outlined"
        density="comfortable"
        :error-messages="titleErrorMessage"
        :disabled="loading"
        required
        class="mb-3"
        prepend-inner-icon="mdi-format-title"
      />

      <!-- Description Input -->
      <v-textarea
        v-model="formData.description"
        label="Menu Description"
        variant="outlined"
        density="comfortable"
        :disabled="loading"
        rows="3"
        class="mb-3"
        prepend-inner-icon="mdi-text"
      />

      <!-- Action Buttons -->
      <div class="d-flex ga-4">
        <v-btn
          type="submit"
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading"
          prepend-icon="mdi-check"
        >
          Save Changes
        </v-btn>
        <v-btn
          color="grey"
          variant="outlined"
          :disabled="loading"
          prepend-icon="mdi-close"
          @click="handleCancel"
        >
          Cancel
        </v-btn>
      </div>
    </v-form>
  </div>
</template>

<script>
export default {
  name: 'MenuEditForm',

  props: {
    menu: {
      type: Object,
      required: true,
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },

  emits: ['save', 'cancel'],

  data() {
    return {
      formValid: false,
      titleErrorMessage: '',
      formData: {
        title: '',
        description: '',
      },
    }
  },

  watch: {
    // Watch for menu prop changes to update form data
    menu: {
      handler(newMenu) {
        if (newMenu && newMenu.data) {
          this.formData = {
            title: newMenu.data.title || newMenu.data.name || '',
            description: newMenu.data.description || newMenu.data.desc || '',
          }
        }
      },
      immediate: true,
    },

    // Clear error message when user starts typing
    'formData.title'() {
      this.titleErrorMessage = ''
    },
  },

  methods: {
    handleSubmit() {
      if (this.loading) return

      // Manual validation
      const title = this.formData.title.trim()

      if (!title) {
        this.titleErrorMessage = 'Title is required'
        return
      }

      if (title.length < 2) {
        this.titleErrorMessage = 'Title must be at least 2 characters'
        return
      }

      if (title.length > 100) {
        this.titleErrorMessage = 'Title must be less than 100 characters'
        return
      }

      // Emit save event with form data
      this.$emit('save', {
        title: title,
        description: this.formData.description.trim(),
      })
    },

    handleCancel() {
      // Reset form
      this.resetForm()
      // Emit cancel event
      this.$emit('cancel')
    },

    resetForm() {
      this.formData = {
        title: '',
        description: '',
      }
      this.titleErrorMessage = ''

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
