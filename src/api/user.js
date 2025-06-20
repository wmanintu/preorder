import { db } from '../config/firebase'
import { collection, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'

const usersCollection = collection(db, 'users')

export default {
  /**
   * Get user document by user ID
   * @param {string} userId - The user ID
   * @returns {Promise} User document snapshot
   */
  async getUser(userId) {
    try {
      const userDocRef = doc(usersCollection, userId)
      const userDoc = await getDoc(userDocRef)
      return userDoc
    } catch (error) {
      console.error('Error getting user:', error)
      throw error
    }
  },

  /**
   * Create a new user document
   * @param {string} userId - The user ID
   * @param {Object} userData - User data
   * @returns {Promise} Operation result
   */
  async createUser(userId, userData) {
    try {
      const userDocRef = doc(usersCollection, userId)
      await setDoc(userDocRef, userData)
      return { success: true, id: userId }
    } catch (error) {
      console.error('Error creating user:', error)
      throw error
    }
  },

  /**
   * Update user document
   * @param {string} userId - The user ID
   * @param {Object} updateData - Data to update
   * @returns {Promise} Operation result
   */
  async updateUser(userId, updateData) {
    try {
      const userDocRef = doc(usersCollection, userId)
      await updateDoc(userDocRef, updateData)
      return { success: true, id: userId }
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  },

  /**
   * Update user's last login timestamp
   * @param {string} userId - The user ID
   * @returns {Promise} Operation result
   */
  async updateLastLogin(userId) {
    try {
      const userDocRef = doc(usersCollection, userId)
      await updateDoc(userDocRef, {
        last_login: new Date().toISOString(),
        updated_date: new Date().toISOString(),
      })
      return { success: true, id: userId }
    } catch (error) {
      console.error('Error updating last login:', error)
      throw error
    }
  },
}
