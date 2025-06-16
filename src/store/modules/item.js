/* eslint-disable no-unused-vars */
import itemApi from "../../api/item.js";
import {
  db,
  auth,
  itemsCollection,
  consumersCollection,
} from "../../config/firebase";
import {
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  deleteDoc,
} from "firebase/firestore";

// initial state
const state = {
  items: [],
  unsubItems: null,
  unsubConsumers: null,
};

// getters
const getters = {
  getItems(state) {
    return state.items;
  },
  getItemAmount(state) {
    let itemAmount = state.items.map((item) => {
      let total = item.consumers.reduce((total, currentValue) => {
        return total + currentValue.amount;
      }, 0);
      let consumers = item.consumers.map(
        (consumer) => consumer.user_display_name
      );
      return { total: total, consumers: consumers, name: item.item_name };
    });
    return itemAmount;
  },
};

const findMatchingItemId = (doc, items) => {
  let matchIndex = items.findIndex((item) => item.id === doc.item_id);
  return matchIndex;
};

// actions
const actions = {
  setItemsListener({ commit }, menuId) {
    const itemsQuery = query(
      itemsCollection,
      where("menu_id", "==", menuId),
      orderBy("item_name", "asc")
    );
    let unsubItems = onSnapshot(
      itemsQuery,
      async (snapshot) => {
        let items = [];

        snapshot.forEach((doc) => {
          let item = Object.assign({ id: doc.id }, doc.data());
          items.push(item);
        });

        const consumersQuery = query(
          consumersCollection,
          where("menu_id", "==", menuId)
        );
        let unsubConsumers = onSnapshot(
          consumersQuery,
          async (consumerSnapshot) => {
            let consumers = [];
            consumerSnapshot.forEach((doc) => {
              let consumer = Object.assign({ consumerId: doc.id }, doc.data());
              consumers.push(consumer);
            });

            // Update items with consumer data
            items.forEach((item) => {
              // Get all consumers for this item
              let itemConsumers = consumers.filter(
                (consumer) => consumer.item_id === item.id
              );
              item.consumers = itemConsumers;

              // Set the current user's amount for this item
              const currentUserConsumer = itemConsumers.find(
                (consumer) => consumer.user_id === auth.currentUser?.uid
              );
              item.amount = currentUserConsumer
                ? currentUserConsumer.amount
                : 0;
            });

            // Handle document changes for cleanup
            consumerSnapshot.docChanges().forEach(async (change) => {
              if (
                change.type === "modified" &&
                change.doc.data().amount === 0
              ) {
                // Delete consumer documents with 0 amount
                try {
                  await deleteDoc(doc(db, "consumers", change.doc.id));
                  console.log(
                    "Zero-amount consumer document deleted:",
                    change.doc.id
                  );
                } catch (error) {
                  console.error("Error removing zero-amount consumer:", error);
                }
              }
            });

            commit("setItems", items);
          },
          (error) => {
            console.log(error);
          }
        );
        commit("setUnsubConsumers", unsubConsumers);
      },
      (error) => {
        console.log(error);
      }
    );
    commit("setUnsubItems", unsubItems);
  },
  unsubItemsListener({ state }) {
    state.unsubItems();
  },
  unsubConsumersListener({ state }) {
    state.unsubConsumers();
  },
  async createItem({ commit }, data) {
    try {
      data.timestamp = Date.now();
      let payload = {};
      payload = Object.assign(payload, data);
      let docRef = await itemApi.createItem(payload);
      return docRef;
    } catch (error) {
      return error;
    }
  },
};

// mutations
const mutations = {
  setItems(state, items) {
    state.items = items;
  },
  setUnsubItems(state, data) {
    state.unsubItems = data;
  },
  setUnsubConsumers(state, data) {
    state.unsubConsumers = data;
  },
};

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};
