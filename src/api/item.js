import { itemsCollection, db } from '../config/firebase'
import {
  query,
  where,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore'

export default {
  async getItems(menuId) {
    try {
      const q = query(itemsCollection, where('menu_id', '==', menuId))
      let querySnapshot = await getDocs(q)
      return querySnapshot
    } catch (error) {
      return error
    }
  },
  async createItem(payload) {
    try {
      let docRef = await addDoc(itemsCollection, payload)
      return docRef
    } catch (error) {
      return error
    }
  },
  async updateItem(itemId, payload) {
    try {
      const itemRef = doc(db, 'items', itemId)
      await updateDoc(itemRef, payload)
      return { id: itemId, ...payload }
    } catch (error) {
      throw error
    }
  },
  async deactivateItem(itemId) {
    try {
      const itemRef = doc(db, 'items', itemId)
      const updateData = {
        active: false,
        deactivated_date: new Date(),
      }
      await updateDoc(itemRef, updateData)
      return { id: itemId, ...updateData }
    } catch (error) {
      throw error
    }
  },
  async deleteItem(itemId) {
    try {
      let docRef = await deleteDoc(doc(db, 'items', itemId))
      return docRef
    } catch (error) {
      return error
    }
  },
}
