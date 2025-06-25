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

    // Create storage reference
    const fileExtension = file.name.split('.').pop()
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
 * Delete user's current profile image
 * @param {string} userId - The user's ID
 * @param {string} photoURL - Current photo URL to determine file extension
 */
export async function deleteProfileImage(userId, photoURL) {
  try {
    if (!photoURL) return

    // Extract file extension from URL or use common extensions
    const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']

    for (const ext of extensions) {
      try {
        const storageRef = ref(storage, `users/${userId}/profile.${ext}`)
        await deleteObject(storageRef)
        console.log(`Profile image deleted successfully: profile.${ext}`)
        break
      } catch (error) {
        // Continue to next extension if file doesn't exist
        if (error.code !== 'storage/object-not-found') {
          console.error(`Error deleting profile.${ext}:`, error)
        }
      }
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
