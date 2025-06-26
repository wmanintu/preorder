<template>
  <v-container>
    <v-row class="mb-4">
      <v-col>
        <v-btn
          @click="redirectToDetail"
          variant="text"
          prepend-icon="mdi-arrow-left"
        >
          Back to Menu Details
        </v-btn>
      </v-col>
    </v-row>

    <v-row v-if="loading">
      <v-col cols="12" md="8" lg="6">
        <!-- Skeleton loading -->
        <div class="mb-6">
          <v-skeleton-loader type="heading" class="mb-4" />
          <v-skeleton-loader type="text" class="mb-6" />
        </div>

        <v-skeleton-loader type="text-field" class="mb-4" />
        <v-skeleton-loader type="article" class="mb-4" />
        <v-skeleton-loader type="button, button" class="d-flex justify-end" />
      </v-col>
    </v-row>

    <v-row v-else>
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
          <div class="d-flex justify-end gap-3">
            <v-btn @click="resetForm(form)" size="large" variant="outlined">
              Reset
            </v-btn>
            <v-btn
              color="primary"
              @click="submitForm"
              :loading="submitting"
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
import { ref, computed, onMounted } from 'vue'
import { mapActions, mapGetters } from 'vuex'
import { useToast } from 'vue-toastification'
import { useRouter, useRoute } from 'vue-router'
import useMenuForm from '@/composables/useMenuForm'

export default {
  name: 'UpdateMenuForm',

  props: ['id'], // Menu ID from route params

  setup(props) {
    const toast = useToast()
    const router = useRouter()
    const route = useRoute()
    const form = ref(null)
    const submitting = ref(false)

    // Use the composable with isEditMode = true
    const {
      valid,
      loading,
      ruleForm,
      titleRules,
      descriptionRules,
      resetForm,
      loadMenuData,
      pageTitle,
      pageDescription,
      submitButtonText,
    } = useMenuForm(true)

    return {
      toast,
      router,
      route,
      valid,
      loading,
      submitting,
      ruleForm,
      titleRules,
      descriptionRules,
      resetForm,
      loadMenuData,
      pageTitle,
      pageDescription,
      submitButtonText,
      form,
    }
  },

  computed: {
    ...mapGetters({
      getMenu: 'Menus/getMenu',
      currentUser: 'Users/getUser',
    }),
    menuId() {
      return this.id || this.$route.params.id
    },
  },

  methods: {
    ...mapActions({
      updateMenu: 'Menus/updateMenu',
      setMenuListener: 'Menus/setMenuListener',
      clearMenuListeners: 'Menus/clearListeners',
    }),

    async loadMenuData() {
      try {
        this.loading = true
        await this.setMenuListener(this.menuId)
        const menu = this.getMenu
        if (menu && menu.data) {
          this.ruleForm.title = menu.data.title || menu.data.name || ''
          this.ruleForm.description =
            menu.data.description || menu.data.desc || ''
          this.ruleForm.active =
            menu.data.active !== undefined ? menu.data.active : true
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
      if (!this.currentUser) {
        this.toast.error('You must be logged in to update a menu')
        return
      }

      const { valid } = await this.$refs.form.validate()

      if (valid) {
        this.submitting = true
        try {
          // Ensure the description is not undefined
          const menuData = {
            ...this.ruleForm,
            description: this.ruleForm.description || '',
          }

          const result = await this.updateMenu({
            id: this.menuId,
            data: menuData,
          })

          if (result && result.success) {
            this.toast.success('Menu updated successfully')
            this.redirectToDetail()
          } else {
            throw new Error('Failed to update menu')
          }
        } catch (error) {
          console.error('Error updating menu:', error)
          let message = 'Failed to update menu'

          // Use the actual error message if available
          if (error.message) {
            message += `: ${error.message}`
          }
          this.toast.error(message)
        } finally {
          this.submitting = false
        }
      }
    },

    redirectToDetail() {
      this.router.push({ name: 'menu-detail', params: { id: this.menuId } })
    },
  },

  async created() {
    await this.loadMenuData()
  },

  beforeUnmount() {
    // Clear listeners when component unmounts
    this.clearMenuListeners()
  },
}
</script>

<style scoped></style>
