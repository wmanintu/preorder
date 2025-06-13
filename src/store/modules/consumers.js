/* eslint-disable no-unused-vars */
import consumersApi from "../../api/consumer.js";
import {
  db,
  consumersCollection,
  itemsCollection,
} from "../../config/firebase";
import {
  query,
  where,
  onSnapshot,
  doc,
  runTransaction,
  getDoc,
  updateDoc,
} from "firebase/firestore";

// initial state
const state = {
  consumers: [],
  unsubConsumersListener: null,
  unsubConsumersItemListener: null,
};

// getters
const getters = {
  getConsumers(state) {
    return state.consumers;
  },
};

// actions
const actions = {
  async createConsumer({ commit }, payload) {
    try {
      let docRef = await consumersApi.addConsumer(payload);
      return docRef;
    } catch (error) {
      return error;
    }
  },
  async getConsumers({ commit }, menuId) {
    const consumersQuery = query(
      consumersCollection,
      where("menu_id", "==", menuId)
    );
    let unsubConsumersListener = onSnapshot(
      consumersQuery,
      async (snapshot) => {
        let consumers = [];
        snapshot.forEach((doc) => {
          if (consumers.length > 0) {
            let matchIndex = consumers.findIndex(
              (consumer) => consumer.user_id === doc.data().user_id
            );
            if (matchIndex >= 0) {
              consumers[matchIndex].item_id_list.push({
                item_id: doc.data().item_id,
                amount: doc.data().amount,
              });
            } else {
              let consumer = doc.data();
              consumer.item_id_list = [
                { item_id: doc.data().item_id, amount: doc.data().amount },
              ];
              consumers.push(consumer);
            }
          } else {
            let consumer = doc.data();
            consumer.item_id_list = [
              { item_id: doc.data().item_id, amount: doc.data().amount },
            ];
            consumers.push(consumer);
          }
        });
        const itemsQuery = query(
          itemsCollection,
          where("menu_id", "==", menuId)
        );
        let unsubConsumersItemListener = onSnapshot(
          itemsQuery,
          async (itemSnapshot) => {
            let items = [];
            itemSnapshot.forEach((doc) => {
              items.push(Object.assign({ item_id: doc.id }, doc.data()));
            });
            consumers.map((consumer) => {
              consumer.item_id_list.map((cItem) => {
                cItem.item_name = "";
                let match = items.find(
                  (item) => item.item_id === cItem.item_id
                );
                if (match) {
                  cItem.item_name = match.item_name;
                }
                return cItem;
              });
              return consumer;
            });
            commit("setConsumers", consumers);
          }
        );
        commit("setUnsubConsumersItemListener", unsubConsumersItemListener);
      }
    );
    commit("setUnsubConsumersListener", unsubConsumersListener);
  },
  unsubConsumersListener({ state }) {
    state.unsubConsumersListener();
  },
  unsubConsumersItemListener({ state }) {
    state.unsubConsumersItemListener();
  },
  async updateConsumer({ commit }, payload) {
    // Create a reference to the SF doc.
    let docRef = doc(db, "consumers", payload.consumerId);
    return runTransaction(db, async (transaction) => {
      // This code may get re-run multiple times if there are conflicts.
      const docSnap = await transaction.get(docRef);
      if (!docSnap.exists()) {
        throw new Error("Document does not exist!");
      }
      let newConsumer = null;
      switch (payload.type) {
        case "add":
          newConsumer = docSnap.data().amount + 1;
          break;
        case "minus":
          newConsumer = docSnap.data().amount - 1;
          break;
      }
      transaction.update(docRef, { amount: newConsumer });
      console.log("consume amount:", newConsumer);
    })
      .then(() => {
        console.log("updateConsumer successfully committed!");
      })
      .catch((error) => {
        console.error("Transaction failed: ", error);
      });
  },
};

// mutations
const mutations = {
  setConsumers(state, consumers) {
    state.consumers = consumers;
  },
  setUnsubConsumersListener(state, data) {
    state.unsubConsumersListener = data;
  },
  setUnsubConsumersItemListener(state, data) {
    state.unsubConsumersItemListener = data;
  },
};

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};
