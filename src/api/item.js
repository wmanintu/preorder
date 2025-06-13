import { itemsCollection, db } from "../config/firebase";
import {
  query,
  where,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
} from "firebase/firestore";

export default {
  async getItems(menuId) {
    try {
      const q = query(itemsCollection, where("menu_id", "==", menuId));
      let querySnapshot = await getDocs(q);
      return querySnapshot;
    } catch (error) {
      return error;
    }
  },
  async createItem(payload) {
    try {
      let docRef = await addDoc(itemsCollection, payload);
      return docRef;
    } catch (error) {
      return error;
    }
  },
  async deleteItem(itemId) {
    try {
      let docRef = await deleteDoc(doc(db, "items", itemId));
      return docRef;
    } catch (error) {
      return error;
    }
  },
};
