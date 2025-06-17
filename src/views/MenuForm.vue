<template>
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
        <v-card elevation="2">
          <!-- Card Header -->
          <v-card-title class="pa-4">
            <h2 class="text-h5 font-weight-bold">Create Menu</h2>
          </v-card-title>

          <v-divider></v-divider>

          <!-- Card Content -->
          <v-card-text class="pa-6">
            <v-form ref="form" v-model="valid" lazy-validation>
              <v-text-field
                v-model="ruleForm.name"
                :rules="nameRules"
                label="Title"
                required
                variant="outlined"
                class="mb-4"
              ></v-text-field>

              <v-textarea
                v-model="ruleForm.desc"
                :rules="descRules"
                label="Description"
                variant="outlined"
                rows="3"
              ></v-textarea>
            </v-form>
          </v-card-text>

          <v-divider></v-divider>

          <!-- Card Footer -->
          <v-card-actions class="pa-4 d-flex justify-end">
            <v-btn @click="resetForm" size="large" class="mr-3"> Reset </v-btn>
            <v-btn
              color="primary"
              @click="submitForm"
              :loading="loading"
              variant="elevated"
              size="large"
            >
              Create
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapActions } from 'vuex'

export default {
  data() {
    return {
      valid: true,
      loading: false,
      ruleForm: {
        name: '',
        desc: '',
        timestamp: '',
      },
      nameRules: [
        v => !!v || 'Title is required',
        v => (v && v.length >= 3) || 'Title must be at least 3 characters',
        v => (v && v.length <= 20) || 'Title must be less than 20 characters',
      ],
      descRules: [
        // Description is optional, so no required rule
      ],
    }
  },
  methods: {
    ...mapActions({
      createMenu: 'Menus/createMenu',
    }),
    async submitForm() {
      const { valid } = await this.$refs.form.validate()

      if (valid) {
        this.loading = true
        try {
          let docRef = await this.createMenu(this.ruleForm)
          if (docRef) {
            this.$toast.success('Menu created successfully')
            this.$router.push({ name: 'menu-list' })
          }
        } catch (error) {
          this.$toast.error('Failed to create menu')
        } finally {
          this.loading = false
        }
      }
    },
    resetForm() {
      this.$refs.form.reset()
    },
    redirectTo(routeName) {
      this.$router.push({ name: routeName })
    },
  },
}
</script>

<style scoped></style>
