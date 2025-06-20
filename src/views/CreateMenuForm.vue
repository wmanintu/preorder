<template>
  <v-container>
    <v-row class="mb-4">
      <v-col>
        <v-btn
          @click="redirectTo('menu-list')"
          variant="text"
          prepend-icon="mdi-arrow-left"
        >
          Back to Menu List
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
          <div class="d-flex justify-end gap-3">
            <v-btn @click="resetForm(form)" size="large" variant="outlined">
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
import { ref, computed } from 'vue'
import { mapActions, mapGetters } from 'vuex'
import { useToast } from 'vue-toastification'
import { useRouter } from 'vue-router'
import useMenuForm from '@/composables/useMenuForm'
import { auth } from '../config/firebase'

export default {
  name: 'CreateMenuForm',

  setup() {
    const toast = useToast()
    const router = useRouter()
    const form = ref(null)

    // Use the composable with isEditMode = false
    const {
      valid,
      loading,
      ruleForm,
      titleRules,
      descriptionRules,
      resetForm,
      pageTitle,
      pageDescription,
      submitButtonText,
    } = useMenuForm(false)

    return {
      toast,
      router,
      valid,
      loading,
      ruleForm,
      titleRules,
      descriptionRules,
      resetForm,
      pageTitle,
      pageDescription,
      submitButtonText,
      form,
    }
  },

  computed: {
    ...mapGetters({
      currentUser: 'Users/getUser',
    }),
  },

  methods: {
    ...mapActions({
      createMenu: 'Menus/createMenu',
    }),

    async submitForm() {
      // Check if user is authenticated
      if (!this.currentUser) {
        this.toast.error('You must be logged in to create a menu')
        return
      }

      const { valid } = await this.$refs.form.validate()

      if (valid) {
        this.loading = true
        try {
          // Ensure the description is not undefined
          const menuData = {
            ...this.ruleForm,
            description: this.ruleForm.description || '',
          }

          console.log('Creating menu with data:', menuData)

          let docRef = await this.createMenu(menuData)
          console.log('Response from createMenu:', docRef)

          if (docRef && docRef.id) {
            this.toast.success('Menu created successfully')
            this.router.push({ name: 'menu-list' })
          } else {
            console.error('docRef does not have an id property:', docRef)
            throw new Error(
              'Failed to create menu: Invalid response from server'
            )
          }
        } catch (error) {
          console.error('Error creating menu:', error)
          let message = 'Failed to create menu'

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

    redirectTo(routeName) {
      this.router.push({ name: routeName })
    },
  },
}
</script>

<style scoped></style>
