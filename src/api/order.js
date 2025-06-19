import { ordersCollection } from '../config/firebase'
import { addDoc } from 'firebase/firestore'

export default {
  async addOrder(data) {
    try {
      let docRef = await addDoc(ordersCollection, data)
      return docRef
    } catch (error) {
      return error
    }
  },
}
