<template>
  <v-container>
    <v-row justify="center">
      <v-col cols="12" sm="8" md="6">
        <v-card class="pa-6">
          <v-card-title class="text-h5 mb-4">User Profile</v-card-title>

          <div class="text-center mb-6">
            <v-avatar size="120" class="mb-4">
              <v-img
                v-if="profileData.photo_url"
                :src="profileData.photo_url"
                alt="Profile Photo"
              />
              <span v-else class="text-h3">
                {{ profileData.display_name?.charAt(0) || 'U' }}
              </span>
            </v-avatar>

            <v-btn
              color="primary"
              variant="outlined"
              @click="triggerFileInput"
              prepend-icon="mdi-camera"
              class="mt-2"
            >
              {{ profileData.photo_url ? 'Change Photo' : 'Upload Photo' }}
            </v-btn>

            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              @change="handleFileUpload"
              style="display: none"
            />
          </div>

          <v-form ref="form" v-model="valid">
            <v-text-field
              v-model="profileData.display_name"
              label="Display Name"
              :rules="nameRules"
              variant="outlined"
              class="mb-4"
            />

            <div class="d-flex justify-end ga-3">
              <v-btn variant="outlined" @click="resetForm"> Reset </v-btn>
              <v-btn
                color="primary"
                @click="saveProfile"
                :loading="loading"
                variant="elevated"
              >
                Save Changes
              </v-btn>
            </div>
          </v-form>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { mapGetters } from 'vuex'
import userApi from '../api/user.js'

export default {
  data() {
    return {
      valid: true,
      loading: false,
      profileData: {
        display_name: '',
        photo_url: null,
      },
      nameRules: [
        v => !!v || 'Display name is required',
        v =>
          (v && v.length >= 2) || 'Display name must be at least 2 characters',
        v =>
          (v && v.length <= 50) ||
          'Display name must be less than 50 characters',
      ],
    }
  },
  computed: {
    ...mapGetters({
      user: 'Users/getUser',
    }),
  },
  async created() {
    await this.loadUserProfile()
  },
  methods: {
    async loadUserProfile() {
      if (!this.user?.id) return

      try {
        this.loading = true
        const userDoc = await userApi.getUser(this.user.id)

        if (userDoc.exists()) {
          const userData = userDoc.data()
          this.profileData = {
            display_name: userData.display_name || '',
            photo_url: userData.photo_url || null,
          }
        }
      } catch (error) {
        console.error('Error loading user profile:', error)
        this.$toast.error('Failed to load profile data')
      } finally {
        this.loading = false
      }
    },

    triggerFileInput() {
      this.$refs.fileInput.click()
    },

    handleFileUpload(event) {
      const file = event.target.files[0]
      if (!file) return

      // TODO: Implement file upload to Firebase Storage
      // For now, just show a message
      this.$toast.info('Photo upload feature will be implemented later')
      console.log('Selected file:', file)
    },

    async saveProfile() {
      const { valid } = await this.$refs.form.validate()
      if (!valid) return

      try {
        this.loading = true

        await userApi.updateUser(this.user.id, {
          display_name: this.profileData.display_name,
          photo_url: this.profileData.photo_url,
          updated_date: new Date().toISOString(),
        })

        this.$toast.success('Profile updated successfully')
      } catch (error) {
        console.error('Error updating profile:', error)
        this.$toast.error('Failed to update profile')
      } finally {
        this.loading = false
      }
    },

    resetForm() {
      this.loadUserProfile()
    },
  },
}
</script>
