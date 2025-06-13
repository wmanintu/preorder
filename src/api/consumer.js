import { consumersCollection } from "../config/firebase";
import { addDoc } from "firebase/firestore";

export default {
  async addConsumer(data) {
    try {
      let docRef = await addDoc(consumersCollection, data);
      return docRef;
    } catch (error) {
      return error;
    }
  },
};
