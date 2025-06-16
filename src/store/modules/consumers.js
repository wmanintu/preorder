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

// Helper functions
/**
 * Calculates the new amount based on operation type
 * @param {number} currentAmount - Current consumer amount
 * @param {string} operationType - 'add' or 'minus'
 * @returns {number} New amount
 */
const calculateNewAmount = (currentAmount, operationType) => {
  switch (operationType) {
    case "add":
      return currentAmount + 1;
    case "minus":
      // Ensure amount doesn't go below 0
      return Math.max(0, currentAmount - 1);
    default:
      throw new Error(`Invalid operation type: ${operationType}`);
  }
};

/**
 * Processes consumer snapshots and organizes them by user
 * @param {QuerySnapshot} snapshot - Firestore snapshot
 * @returns {Array} Processed consumers array
 */
const processConsumerSnapshots = (snapshot) => {
  const consumers = [];

  snapshot.forEach((doc) => {
    const consumerData = doc.data();
    const existingConsumerIndex = consumers.findIndex(
      (consumer) => consumer.user_id === consumerData.user_id
    );

    if (existingConsumerIndex >= 0) {
      // Add item to existing consumer
      consumers[existingConsumerIndex].item_id_list.push({
        item_id: consumerData.item_id,
        amount: consumerData.amount,
      });
    } else {
      // Create new consumer entry
      const consumer = {
        ...consumerData,
        item_id_list: [
          {
            item_id: consumerData.item_id,
            amount: consumerData.amount,
          },
        ],
      };
      consumers.push(consumer);
    }
  });

  return consumers;
};

/**
 * Sets up the items listener for consumer data enrichment (one-time setup)
 * @param {Function} commit - Vuex commit function
 * @param {string} menuId - Menu ID
 */
const setupItemsListener = (commit, menuId) => {
  const itemsQuery = query(itemsCollection, where("menu_id", "==", menuId));

  const unsubConsumersItemListener = onSnapshot(
    itemsQuery,
    (itemSnapshot) => {
      const items = [];

      itemSnapshot.forEach((doc) => {
        items.push({
          item_id: doc.id,
          ...doc.data(),
        });
      });

      // Enrich existing consumers with item names
      commit("enrichConsumersWithItemNames", items);

      console.log(
        `Updated item names for ${items.length} items in menu ${menuId}`
      );
    },
    (error) => {
      console.error("Error listening to items for consumer enrichment:", error);
    }
  );

  commit("setUnsubConsumersItemListener", unsubConsumersItemListener);
  console.log(
    `Set up items listener for consumer enrichment in menu ${menuId}`
  );
};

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
  /**
   * Creates a new consumer for an item
   * @param {Object} context - Vuex action context
   * @param {Object} payload - Consumer data
   * @param {string} payload.item_id - The item ID
   * @param {string} payload.menu_id - The menu ID
   * @param {string} payload.user_id - The user ID
   * @param {string} payload.user_display_name - The user display name
   * @param {number} payload.amount - Initial amount (default: 1)
   */
  async createConsumer({ commit }, payload) {
    // Validate required fields
    const requiredFields = [
      "item_id",
      "menu_id",
      "user_id",
      "user_display_name",
    ];
    const missingFields = requiredFields.filter((field) => !payload[field]);

    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
    }

    try {
      const consumerData = {
        ...payload,
        amount: payload.amount || 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const docRef = await consumersApi.addConsumer(consumerData);
      return { id: docRef.id, ...consumerData };
    } catch (error) {
      const errorMessage = `Failed to create consumer: ${error.message}`;
      console.error(errorMessage, { payload, error });
      throw new Error(errorMessage);
    }
  }
  /**
   * Sets up listeners for consumers and items in a menu
   * @param {Object} context - Vuex action context
   * @param {string} menuId - The menu ID to listen to
   */,
  async getConsumers({ commit, state }, menuId) {
    if (!menuId) {
      throw new Error("Menu ID is required");
    }

    // Clean up existing listeners before setting up new ones
    if (state.unsubConsumersListener) {
      try {
        state.unsubConsumersListener();
      } catch (error) {
        console.warn("Error unsubscribing existing consumers listener:", error);
      }
    }

    if (state.unsubConsumersItemListener) {
      try {
        state.unsubConsumersItemListener();
      } catch (error) {
        console.warn(
          "Error unsubscribing existing consumers item listener:",
          error
        );
      }
    }

    try {
      const consumersQuery = query(
        consumersCollection,
        where("menu_id", "==", menuId)
      );

      const unsubConsumersListener = onSnapshot(
        consumersQuery,
        (snapshot) => {
          const consumers = processConsumerSnapshots(snapshot);

          // Update consumers in state
          commit("setConsumers", consumers);

          console.log(
            `Updated consumers: ${consumers.length} consumers found for menu ${menuId}`
          );
        },
        (error) => {
          console.error("Error listening to consumers:", error);
          throw new Error(`Failed to listen to consumers: ${error.message}`);
        }
      );

      // Set up items listener (one-time setup)
      setupItemsListener(commit, menuId);

      commit("setUnsubConsumersListener", unsubConsumersListener);

      console.log(`Successfully set up consumers listener for menu ${menuId}`);
    } catch (error) {
      console.error("Error setting up consumers listener:", error);
      throw error;
    }
  },

  /**
   * Unsubscribes from the consumers listener
   * @param {Object} context - Vuex action context
   */
  unsubConsumersListener({ state }) {
    if (
      state.unsubConsumersListener &&
      typeof state.unsubConsumersListener === "function"
    ) {
      try {
        state.unsubConsumersListener();
        console.log("Successfully unsubscribed from consumers listener");
      } catch (error) {
        console.error("Error unsubscribing from consumers listener:", error);
      }
    }
  },

  /**
   * Unsubscribes from the consumers item listener
   * @param {Object} context - Vuex action context
   */
  unsubConsumersItemListener({ state }) {
    if (
      state.unsubConsumersItemListener &&
      typeof state.unsubConsumersItemListener === "function"
    ) {
      try {
        state.unsubConsumersItemListener();
        console.log("Successfully unsubscribed from consumers item listener");
      } catch (error) {
        console.error(
          "Error unsubscribing from consumers item listener:",
          error
        );
      }
    }
  },
  /**
   * Updates the amount for an existing consumer
   * @param {Object} context - Vuex action context
   * @param {Object} payload - Update payload
   * @param {string} payload.consumerId - The consumer document ID
   * @param {string} payload.type - Operation type ('add' or 'minus')
   * @param {string} payload.item_id - The item ID being updated
   * @param {string} payload.menu_id - The menu ID
   * @param {string} payload.user_id - The user ID
   * @param {string} payload.user_display_name - The user display name
   */
  async updateConsumer({ commit }, payload) {
    // Validate required fields
    if (!payload.consumerId || !payload.type) {
      throw new Error("Consumer ID and operation type are required");
    }

    if (!["add", "minus"].includes(payload.type)) {
      throw new Error("Invalid operation type. Must be 'add' or 'minus'");
    }

    const consumerDocRef = doc(db, "consumers", payload.consumerId);

    try {
      const result = await runTransaction(db, async (transaction) => {
        const consumerDoc = await transaction.get(consumerDocRef);

        if (!consumerDoc.exists()) {
          throw new Error(
            `Consumer document with ID ${payload.consumerId} does not exist`
          );
        }

        const currentAmount = consumerDoc.data().amount || 0;
        const newAmount = calculateNewAmount(currentAmount, payload.type);

        // Update the consumer document
        transaction.update(consumerDocRef, {
          amount: newAmount,
          // Update timestamp for better tracking
          updated_at: new Date().toISOString(),
        });

        return { newAmount, consumerId: payload.consumerId };
      });

      return result;
    } catch (error) {
      // Add more context to the error
      const errorMessage = `Failed to update consumer ${payload.consumerId}: ${error.message}`;
      console.error(errorMessage, { payload, error });
      throw new Error(errorMessage);
    }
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
  /**
   * Enriches existing consumers with item names from items data
   * @param {Object} state - Vuex state
   * @param {Array} items - Items array with id and name
   */
  enrichConsumersWithItemNames(state, items) {
    state.consumers = state.consumers.map((consumer) => ({
      ...consumer,
      item_id_list: consumer.item_id_list.map((cItem) => {
        const matchingItem = items.find(
          (item) => item.item_id === cItem.item_id
        );
        return {
          ...cItem,
          item_name: matchingItem ? matchingItem.item_name : "",
        };
      }),
    }));
  },
};

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};
