<template>
  <!-- 
    NOTE: THIS COMPONENT IS DEPRECATED
    Please use CreateMenuForm.vue or UpdateMenuForm.vue instead
  -->
  <v-container>
    <v-row class="mb-4">
      <v-col>
        <v-btn
          @click="redirectTo('menu-list')"
          variant="text"
          prepend-icon="mdi-arrow-left"
        >
          Back
        </v-btn>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="8" lg="6">
        <!-- Form Header -->
        <div class="mb-6">
          <h2 class="text-h4 font-weight-bold mb-2">{{ pageTitle }}</h2>
          <p class="text-body-1 text-medium-emphasis">
            {{ pageDescription }}
          </p>
        </div>

        <!-- Form -->
        <v-form ref="form" v-model="valid" lazy-validation>
          <v-text-field
            v-model="ruleForm.title"
            :rules="titleRules"
            label="Title"
            required
            variant="outlined"
            class="mb-4"
          ></v-text-field>

          <v-textarea
            v-model="ruleForm.description"
            :rules="descriptionRules"
            label="Description"
            variant="outlined"
            rows="3"
            class="mb-4"
          ></v-textarea>

          <v-switch
            v-model="ruleForm.active"
            label="Active"
            color="primary"
            class="mb-6"
            hide-details
          ></v-switch>

          <!-- Form Actions -->
          <div class="d-flex justify-end ga-3">
            <v-btn @click="resetForm" size="large" variant="outlined">
              Reset
            </v-btn>
            <v-btn
              color="primary"
              @click="submitForm"
              :loading="loading"
              variant="elevated"
              size="large"
            >
              {{ submitButtonText }}
            </v-btn>
          </div>
        </v-form>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapActions, mapGetters } from 'vuex'
import { useToast } from 'vue-toastification'
import { auth } from '../config/firebase'

export default {
  props: ['id'], // Menu ID for edit mode
  setup() {
    // Create a toast instance
    const toast = useToast()
    return { toast }
  },
  data() {
    return {
      valid: true,
      loading: false,
      ruleForm: {
        title: '',
        description: '',
        active: true,
      },
      titleRules: [
        v => !!v || 'Title is required',
        v => (v && v.length >= 3) || 'Title must be at least 3 characters',
        v => (v && v.length <= 50) || 'Title must be less than 50 characters',
      ],
      descriptionRules: [
        v =>
          !v ||
          v.length <= 500 ||
          'Description must be less than 500 characters',
      ],
    }
  },
  computed: {
    ...mapGetters({
      getMenu: 'Menus/getMenu',
      currentUser: 'Users/getUser',
    }),
    isEditMode() {
      return !!this.id
    },
    pageTitle() {
      return this.isEditMode ? 'Edit Menu' : 'Create Menu'
    },
    pageDescription() {
      return this.isEditMode
        ? 'Update the menu details below'
        : 'Fill in the details below to create a new menu'
    },
    submitButtonText() {
      return this.isEditMode ? 'Update' : 'Create'
    },
    backRoute() {
      return this.isEditMode
        ? { name: 'menu-detail', params: { id: this.id } }
        : { name: 'menu-list' }
    },
  },
  async created() {
    if (this.isEditMode) {
      await this.loadMenuData()
    }
  },
  methods: {
    ...mapActions({
      createMenu: 'Menus/createMenu',
      setMenuListener: 'Menus/setMenuListener',
      unsubMenuListener: 'Menus/unsubMenuListener',
    }),
    async loadMenuData() {
      try {
        this.loading = true
        await this.setMenuListener(this.id)
        const menu = this.getMenu
        if (menu && menu.data) {
          this.ruleForm = {
            title: menu.data.title || menu.data.name || '',
            description: menu.data.description || menu.data.desc || '',
            active: menu.data.active !== undefined ? menu.data.active : true,
          }
        }
      } catch (error) {
        console.error('Error loading menu:', error)
        this.toast.error('Failed to load menu data')
      } finally {
        this.loading = false
      }
    },
    async submitForm() {
      // Check if user is authenticated
      console.log('Current user check:', this.currentUser, auth.currentUser)
      if (!this.currentUser) {
        this.toast.error('You must be logged in to create a menu')
        return
      }

      const { valid } = await this.$refs.form.validate()

      if (valid) {
        this.loading = true
        try {
          if (this.isEditMode) {
            // TODO: Implement update menu action
            this.toast.success('Menu updated successfully')
            this.$router.push({ name: 'menu-detail', params: { id: this.id } })
          } else {
            let docRef = await this.createMenu(this.ruleForm)
            if (docRef && docRef.id) {
              this.toast.success('Menu created successfully')
              this.$router.push({ name: 'menu-list' })
            } else {
              throw new Error('Failed to create menu')
            }
          }
        } catch (error) {
          console.error('Error submitting form:', error)
          let message = this.isEditMode
            ? 'Failed to update menu'
            : 'Failed to create menu'

          // Use the actual error message if available
          if (error.message) {
            message += `: ${error.message}`
          }
          this.toast.error(message)
        } finally {
          this.loading = false
        }
      }
    },
    resetForm() {
      this.$refs.form.reset()
    },
    redirectTo(routeName) {
      if (routeName === 'menu-list') {
        this.$router.push(this.backRoute)
      } else {
        this.$router.push({ name: routeName })
      }
    },
  },
  beforeUnmount() {
    if (this.isEditMode) {
      this.unsubMenuListener()
    }
  },
}
</script>

<style scoped></style>
