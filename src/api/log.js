import { logsCollection } from '../config/firebase'
import { addDoc, serverTimestamp } from 'firebase/firestore'

export default {
  async createLog(data) {
    try {
      const logData = {
        ...data,
        timestamp: serverTimestamp(),
      }
      const docRef = await addDoc(logsCollection, logData)
      return docRef
    } catch (error) {
      console.error('Error creating log:', error)
      throw error
    }
  },
}
