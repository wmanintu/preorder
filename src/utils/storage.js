import { storage, auth } from '@/config/firebase'
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage'
import { updateProfile } from 'firebase/auth'

/**
 * Upload user profile image to Firebase Storage
 * @param {File} file - The image file to upload
 * @param {string} userId - The user's ID
 * @returns {Promise<string>} - The download URL of the uploaded image
 */
export async function uploadProfileImage(file, userId) {
  try {
    // Validate file type
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
    ]
    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        'Invalid file type. Please upload JPG, PNG, GIF, or WebP images.'
      )
    }

    // Validate file size (500KB limit for profile images)
    const maxSize = 500 * 1024 // 500KB
    if (file.size > maxSize) {
      throw new Error(
        'File size too large. Please upload images smaller than 500KB.'
      )
    }

    // Clean up old profile images before uploading new one
    await cleanupOldProfileImages(userId)

    // Create storage reference
    const fileExtension = file.name.split('.').pop().toLowerCase()
    const storageRef = ref(storage, `users/${userId}/profile.${fileExtension}`)

    // Upload file
    console.log('Uploading profile image...')
    const snapshot = await uploadBytes(storageRef, file)

    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref)

    // Update user's profile with new photo URL
    if (auth.currentUser && auth.currentUser.uid === userId) {
      await updateProfile(auth.currentUser, {
        photoURL: downloadURL,
      })
    }

    console.log('Profile image uploaded successfully:', downloadURL)
    return downloadURL
  } catch (error) {
    console.error('Error uploading profile image:', error)
    throw error
  }
}

/**
 * Clean up old profile images before uploading new one
 * This ensures only the latest profile image exists
 * @param {string} userId - The user's ID
 */
async function cleanupOldProfileImages(userId) {
  const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']

  console.log('🧹 Cleaning up old profile images...')

  for (const ext of extensions) {
    try {
      const oldRef = ref(storage, `users/${userId}/profile.${ext}`)
      await deleteObject(oldRef)
      console.log(`🗑️ Deleted old profile image: profile.${ext}`)
    } catch (error) {
      // Silently ignore errors for non-existent files
      if (error.code !== 'storage/object-not-found') {
        console.log(`⚠️ Could not delete profile.${ext}:`, error.message)
      }
    }
  }
}

/**
 * Delete user's current profile image
 * @param {string} userId - The user's ID
 * @param {string} photoURL - Current photo URL to determine file extension (optional)
 */
export async function deleteProfileImage(userId, photoURL = null) {
  try {
    console.log('🗑️ Deleting profile image...')

    // If photoURL is provided, try to extract the extension
    let targetExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']

    if (photoURL) {
      // Try to extract file extension from URL
      const urlMatch = photoURL.match(/profile\.([a-zA-Z0-9]+)/)
      if (urlMatch && urlMatch[1]) {
        const extractedExt = urlMatch[1].toLowerCase()
        // Put the extracted extension first in the list
        targetExtensions = [
          extractedExt,
          ...targetExtensions.filter(ext => ext !== extractedExt),
        ]
      }
    }

    let deleted = false
    for (const ext of targetExtensions) {
      try {
        const storageRef = ref(storage, `users/${userId}/profile.${ext}`)
        await deleteObject(storageRef)
        console.log(`✅ Profile image deleted successfully: profile.${ext}`)
        deleted = true
        break // Stop after first successful deletion
      } catch (error) {
        // Continue to next extension if file doesn't exist
        if (error.code !== 'storage/object-not-found') {
          console.error(`❌ Error deleting profile.${ext}:`, error)
        }
      }
    }

    if (!deleted) {
      console.log('ℹ️ No profile image found to delete')
    }
  } catch (error) {
    console.error('Error deleting profile image:', error)
    throw error
  }
}

/**
 * Get optimized image URL for different sizes
 * @param {string} photoURL - Original photo URL
 * @param {number} size - Desired size (width/height)
 * @returns {string} - Optimized image URL
 */
export function getOptimizedImageURL(photoURL, size = 120) {
  if (!photoURL) return null

  // For Firebase Storage URLs, you can add size parameters
  // This is a basic implementation - you might want to use Firebase's image resizing
  return photoURL + `?width=${size}&height=${size}`
}
