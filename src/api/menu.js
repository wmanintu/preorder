import { menusCollection, db } from '../config/firebase'
import {
  getDocs,
  addDoc,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'

export default {
  async getMenus() {
    try {
      let querySnapshots = await getDocs(menusCollection)
      return querySnapshots
    } catch (error) {
      return error
    }
  },
  async createMenu(data) {
    try {
      // Ensure the new schema fields are included
      const menuData = {
        title: data.title || '',
        description: data.description || '', // Ensure it's never undefined
        active: data.active !== undefined ? data.active : true,
        created_by: data.created_by,
        created_date: serverTimestamp(),
      }

      console.log('API: Sending menu data to Firestore:', menuData)
      let docRef = await addDoc(menusCollection, menuData)
      console.log('API: Document created with reference:', docRef)
      return docRef
    } catch (error) {
      console.error('API: Error creating menu in Firestore:', error)
      throw error // Re-throw the error instead of returning it
    }
  },
  async getMenu(menuId) {
    try {
      let querySnapshot = await getDoc(doc(db, 'menus', menuId))
      return querySnapshot
    } catch (error) {
      return error
    }
  },
  async updateMenu(menuId, data) {
    try {
      const menuRef = doc(db, 'menus', menuId)

      // Ensure the update schema fields are included
      const menuData = {
        title: data.title || '',
        description: data.description || '', // Ensure description is never undefined
        active: data.active !== undefined ? data.active : true,
        updated_by: data.updated_by,
        updated_date: serverTimestamp(),
      }

      await updateDoc(menuRef, menuData)
      return { success: true, id: menuId }
    } catch (error) {
      console.error('Error updating menu:', error)
      throw error
    }
  },
  async updateMenuStatus(menuId, data) {
    try {
      const menuRef = doc(db, 'menus', menuId)

      // Only update status-related fields, don't touch title/description
      const statusData = {
        active: data.active !== undefined ? data.active : true,
        updated_by: data.updated_by,
        updated_date: serverTimestamp(),
      }

      await updateDoc(menuRef, statusData)
      return { success: true, id: menuId }
    } catch (error) {
      console.error('Error updating menu status:', error)
      throw error
    }
  },
}
