<template>
  <div class="px-4">
    <!-- Back Button -->
    <v-btn
      @click="goBack"
      variant="text"
      prepend-icon="mdi-arrow-left"
      class="mb-6"
    >
      Back
    </v-btn>

    <!-- Page Title -->
    <h1 class="text-h4 mb-8">Profile</h1>

    <!-- User Avatar Section -->
    <div class="d-flex align-center mb-8">
      <div class="avatar-container" @click="triggerFileInput">
        <v-avatar size="120" color="grey-lighten-4" class="mr-6 avatar-hover">
          <v-img v-if="userPhotoURL" :src="userPhotoURL" alt="Profile Photo" />
          <v-icon v-else size="60" color="grey-darken-1">mdi-account</v-icon>
        </v-avatar>

        <!-- Hover Overlay -->
        <div class="avatar-overlay">
          <v-icon color="white" size="40">mdi-camera</v-icon>
        </div>

        <!-- Loading Overlay -->
        <div v-if="uploading" class="avatar-loading">
          <v-progress-circular
            indeterminate
            color="white"
            size="40"
          ></v-progress-circular>
        </div>
      </div>

      <!-- Hidden File Input -->
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        @change="handleFileUpload"
        style="display: none"
      />

      <!-- User Basic Info -->
      <div>
        <h2 class="text-h5 mb-2">
          {{ user?.displayName || 'Anonymous User' }}
        </h2>
        <p class="text-body-1 text-medium-emphasis">
          {{ user?.email || 'No email provided' }}
        </p>
        <p class="text-caption text-medium-emphasis mt-2">
          Click avatar to change profile picture (max 500KB)
        </p>
      </div>
    </div>

    <!-- Detailed User Information -->
    <v-divider class="mb-6"></v-divider>

    <div class="user-details">
      <div class="mb-4">
        <div class="d-flex align-center justify-space-between mb-2">
          <h3 class="text-h6 text-medium-emphasis">Display Name</h3>
          <v-tooltip
            v-if="!editingDisplayName"
            location="top"
            text="Edit display name"
          >
            <template v-slot:activator="{ props }">
              <v-btn
                v-bind="props"
                icon
                size="small"
                variant="text"
                @click="startEditDisplayName"
              >
                <v-icon size="16">mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-tooltip>
        </div>

        <!-- Display Mode -->
        <div v-if="!editingDisplayName">
          <p class="text-body-1">{{ user?.displayName || 'Not provided' }}</p>
        </div>

        <!-- Edit Mode -->
        <div v-else class="edit-display-name">
          <v-text-field
            v-model="newDisplayName"
            variant="outlined"
            density="compact"
            placeholder="Enter display name"
            :loading="updatingDisplayName"
            @keyup.enter="saveDisplayName"
            @keyup.escape="cancelEditDisplayName"
          ></v-text-field>

          <div class="d-flex gap-2 mt-2">
            <v-btn
              size="small"
              color="primary"
              variant="elevated"
              :loading="updatingDisplayName"
              @click="saveDisplayName"
            >
              <v-icon start>mdi-check</v-icon>
              Save
            </v-btn>
            <v-btn
              size="small"
              variant="outlined"
              @click="cancelEditDisplayName"
              :disabled="updatingDisplayName"
            >
              <v-icon start>mdi-close</v-icon>
              Cancel
            </v-btn>
          </div>
        </div>
      </div>

      <div class="mb-4">
        <h3 class="text-h6 text-medium-emphasis mb-2">Email Address</h3>
        <p class="text-body-1">{{ user?.email || 'Not provided' }}</p>
      </div>

      <div class="mb-4">
        <h3 class="text-h6 text-medium-emphasis mb-2">Account Status</h3>
        <v-chip
          :color="user?.emailVerified ? 'success' : 'warning'"
          size="small"
          variant="tonal"
        >
          {{ user?.emailVerified ? 'Verified' : 'Unverified' }}
        </v-chip>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import { uploadProfileImage } from '@/utils/storage'
import { updateProfile } from 'firebase/auth'
import { auth } from '@/config/firebase'
import { useToast } from 'vue-toastification'
import userApi from '@/api/user'

export default {
  setup() {
    // Create a toast instance
    const toast = useToast()
    return { toast }
  },
  data() {
    return {
      uploading: false,
      editingDisplayName: false,
      newDisplayName: '',
      updatingDisplayName: false,
    }
  },
  computed: {
    ...mapGetters({
      user: 'Users/getUser',
    }),
    // Get user photo URL from Firestore photo_url or Firebase Auth photoURL
    userPhotoURL() {
      // Check Firestore first (from user collection document)
      if (this.user?.photo_url) {
        return this.user.photo_url
      }
      // Fallback to Firebase Auth photoURL
      if (this.user?.photoURL) {
        return this.user.photoURL
      }
      return null
    },
  },
  methods: {
    goBack() {
      this.$router.go(-1)
    },

    triggerFileInput() {
      if (!this.uploading) {
        this.$refs.fileInput.click()
      }
    },

    async handleFileUpload(event) {
      const file = event.target.files[0]
      if (!file || !this.user?.uid) return

      this.uploading = true

      try {
        const photoURL = await uploadProfileImage(file, this.user.uid)

        // Update user in Firestore users collection
        await userApi.updateUser(this.user.uid, {
          photo_url: photoURL,
          updated_date: new Date().toISOString(),
        })

        // Update user in Vuex store with both photo_url and photoURL for consistency
        this.$store.commit('Users/setUser', {
          ...this.user,
          photo_url: photoURL, // Firestore field
          photoURL: photoURL, // Firebase Auth field
        })

        this.toast.success('Profile image updated successfully!')
      } catch (error) {
        console.error('Error uploading profile image:', error)
        this.toast.error(error.message || 'Failed to upload profile image')
      } finally {
        this.uploading = false
        // Clear the file input
        event.target.value = ''
      }
    },

    startEditDisplayName() {
      this.newDisplayName = this.user?.displayName || ''
      this.editingDisplayName = true
    },

    cancelEditDisplayName() {
      this.editingDisplayName = false
      this.newDisplayName = ''
    },

    async saveDisplayName() {
      if (!this.newDisplayName.trim() || !this.user?.uid) {
        this.toast.error('Please enter a valid display name')
        return
      }

      if (this.newDisplayName.trim() === this.user?.displayName) {
        // No change, just exit edit mode
        this.cancelEditDisplayName()
        return
      }

      this.updatingDisplayName = true

      try {
        const trimmedName = this.newDisplayName.trim()

        // Update Firebase Auth profile
        if (auth.currentUser) {
          await updateProfile(auth.currentUser, {
            displayName: trimmedName,
          })
        }

        // Update user in Firestore users collection
        await userApi.updateUser(this.user.uid, {
          displayName: trimmedName,
          updated_date: new Date().toISOString(),
        })

        // Update user in Vuex store
        this.$store.commit('Users/setUser', {
          ...this.user,
          displayName: trimmedName,
        })

        this.toast.success('Display name updated successfully!')
        this.editingDisplayName = false
        this.newDisplayName = ''
      } catch (error) {
        console.error('Error updating display name:', error)
        this.toast.error(error.message || 'Failed to update display name')
      } finally {
        this.updatingDisplayName = false
      }
    },
  },
}
</script>

<style scoped>
.avatar-container {
  position: relative;
  cursor: pointer;
}

.avatar-hover {
  transition: opacity 0.3s ease;
}

.avatar-container:hover .avatar-hover {
  opacity: 0.7;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 120px;
  height: 120px;
  background-color: rgba(0, 0, 0, 0.6);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.avatar-container:hover .avatar-overlay {
  opacity: 1;
}

.avatar-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 120px;
  height: 120px;
  background-color: rgba(0, 0, 0, 0.7);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.edit-display-name {
  max-width: 400px;
}

.gap-2 {
  gap: 8px;
}
</style>
