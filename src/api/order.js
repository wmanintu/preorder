import { ordersCollection, db } from '../config/firebase'
import {
  addDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

export default {
  async addOrder(data) {
    try {
      let docRef = await addDoc(ordersCollection, data)
      return docRef
    } catch (error) {
      return error
    }
  },

  async deactivateOrdersByItemId(itemId) {
    try {
      // Query all orders with this item_id
      const q = query(ordersCollection, where('item_id', '==', itemId))
      const querySnapshot = await getDocs(q)

      // Use batch to update multiple documents efficiently
      const batch = writeBatch(db)

      querySnapshot.forEach(orderDoc => {
        const orderRef = doc(db, 'orders', orderDoc.id)
        batch.update(orderRef, {
          active: false,
          deactivated_date: new Date(),
          deactivated_reason: 'Item was deleted',
        })
      })

      // Commit the batch
      await batch.commit()

      console.log(`Deactivated ${querySnapshot.size} orders for item ${itemId}`)
      return { deactivatedOrdersCount: querySnapshot.size }
    } catch (error) {
      console.error('Error deactivating orders:', error)
      throw error
    }
  },
}
