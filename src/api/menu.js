import { menusCollection, db } from "../config/firebase";
import { getDocs, addDoc, doc, getDoc } from "firebase/firestore";

export default {
  async getMenus() {
    try {
      let querySnapshots = await getDocs(menusCollection);
      return querySnapshots;
    } catch (error) {
      return error;
    }
  },
  async createMenu(data) {
    try {
      let docRef = await addDoc(menusCollection, data);
      return docRef;
    } catch (error) {
      return error;
    }
  },
  async getMenu(menuId) {
    try {
      let querySnapshot = await getDoc(doc(db, "menus", menuId));
      return querySnapshot;
    } catch (error) {
      return error;
    }
  },
};
