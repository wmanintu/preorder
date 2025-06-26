import ordersApi from '@/api/order.js'
import { db, ordersCollection, usersCollection } from '../../config/firebase.js'
import {
  query,
  where,
  onSnapshot,
  doc,
  runTransaction,
  getDoc,
  increment,
} from 'firebase/firestore'
/*
NOTE: orders collection
ordered_at: timestamp
item_id: string (reference to item document)
menu_id: string (reference to menu document)
quantity: number
user_id: string (reference to user document)
*/

// Helper function to fetch user data
const fetchUserData = async (userId, orderData = {}) => {
  try {
    const userDocRef = doc(usersCollection, userId)
    const userDoc = await getDoc(userDocRef)

    if (userDoc.exists()) {
      return { id: userDoc.id, ...userDoc.data() }
    } else {
      console.warn(`User not found: ${userId}`)
      return {
        id: userId,
        displayName: orderData.user_display_name || 'Unknown User',
        email: orderData.user_email || 'unknown@example.com',
      }
    }
  } catch (error) {
    // Handle permission errors gracefully
    if (error.code === 'permission-denied') {
      console.warn(`Permission denied for user ${userId}, using order data`)
      return {
        id: userId,
        displayName: orderData.user_display_name || 'Unknown User',
        email: orderData.user_email || 'unknown@example.com',
      }
    }
    console.error(`Error fetching user ${userId}:`, error)
    return {
      id: userId,
      displayName: orderData.user_display_name || 'Unknown User',
      email: orderData.user_email || 'unknown@example.com',
    }
  }
}

const processOrderSnapshots = async snapshot => {
  const orders = []
  const rawOrders = [] // Keep track of individual order documents
  const userCache = new Map() // Cache to avoid duplicate user fetches
  const orderDataByUser = new Map() // Store order data by user ID for fallback

  // First pass: collect all unique user IDs and their order data
  const userIds = new Set()
  snapshot.forEach(doc => {
    const orderData = doc.data()
    if (orderData.user_id) {
      userIds.add(orderData.user_id)
      // Store order data for fallback user info
      if (!orderDataByUser.has(orderData.user_id)) {
        orderDataByUser.set(orderData.user_id, orderData)
      }
    }
  })

  // Fetch all user data in parallel with fallback to order data
  const userFetchPromises = Array.from(userIds).map(async userId => {
    const orderData = orderDataByUser.get(userId) || {}
    const userData = await fetchUserData(userId, orderData)
    userCache.set(userId, userData)
    return userData
  })

  try {
    await Promise.all(userFetchPromises)
  } catch (error) {
    console.error('Error fetching user data:', error)
  }

  // Second pass: process orders with user data
  snapshot.forEach(doc => {
    const orderData = doc.data()
    const userData = userCache.get(orderData.user_id) || {
      id: orderData.user_id,
      displayName: orderData.user_display_name || 'Unknown User',
      email: 'unknown@example.com',
    }

    // Store raw order document for lookups
    rawOrders.push({
      id: doc.id,
      ...orderData,
      user: userData,
    })

    const existingOrderIndex = orders.findIndex(
      order => order.user_id === orderData.user_id
    )

    if (existingOrderIndex >= 0) {
      orders[existingOrderIndex].item_id_list.push({
        item_id: orderData.item_id,
        quantity: orderData.quantity,
        order_id: doc.id, // Include the document ID
      })
    } else {
      const order = {
        ...orderData,
        user: userData, // Include full user data
        user_display_name:
          userData.displayName || orderData.user_display_name || 'Unknown User',
        item_id_list: [
          {
            item_id: orderData.item_id,
            quantity: orderData.quantity,
            order_id: doc.id, // Include the document ID
          },
        ],
      }
      orders.push(order)
    }
  })

  return { orders, rawOrders }
}

const state = {
  orders: [],
  rawOrders: [], // Individual order documents with IDs
  unsubOrdersListener: null,
  unsubOrdersItemListener: null,
  loading: false,
}

const getters = {
  getOrders(state) {
    return state.orders
  },

  isLoading(state) {
    return state.loading
  },

  getOrdersWithUsers(state) {
    // Return orders that have user data attached
    return state.orders.filter(order => order.user)
  },

  getOrdersByUserId: state => userId => {
    return state.orders.filter(order => order.user_id === userId)
  },

  getOrderSummary(state) {
    // Return a summary of orders grouped by user
    return state.orders.map(order => ({
      user_id: order.user_id,
      user_display_name: order.user_display_name,
      user_email: order.user?.email,
      total_items: order.item_id_list?.length || 0,
      total_quantity:
        order.item_id_list?.reduce((sum, item) => sum + item.quantity, 0) || 0,
      items: order.item_id_list || [],
    }))
  },

  // Find order document ID by user and item
  getOrderIdByUserAndItem: state => (userId, itemId) => {
    // Search through raw orders to find the one matching both user_id and item_id
    const order = state.rawOrders.find(
      order => order.user_id === userId && order.item_id === itemId
    )
    return order ? order.id : null
  },

  // Get order quantity for specific user and item
  getOrderQuantity: state => (userId, itemId) => {
    const order = state.rawOrders.find(
      order => order.user_id === userId && order.item_id === itemId
    )
    const quantity = order ? order.quantity || 0 : 0
    console.log(
      `Getting order quantity for user ${userId}, item ${itemId}: ${quantity}`,
      { order, rawOrders: state.rawOrders }
    )
    return quantity
  },
}

const actions = {
  async createOrder(_, payload) {
    const requiredFields = [
      'item_id',
      'menu_id',
      'user_id',
      'user_display_name',
    ]
    const missingFields = requiredFields.filter(field => !payload[field])

    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(', ')}`)
    }

    try {
      const orderData = {
        ...payload,
        quantity: payload.quantity || 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        // Include user_email if provided for better fallback data
        user_email: payload.user_email || 'unknown@example.com',
      }

      const docRef = await ordersApi.addOrder(orderData)
      return { id: docRef.id, ...orderData }
    } catch (error) {
      const errorMessage = `Failed to create order: ${error.message}`
      console.error(errorMessage, { payload, error })
      throw new Error(errorMessage)
    }
  },

  async getOrders({ commit, state }, menuId) {
    if (!menuId) {
      throw new Error('Menu ID is required')
    }

    if (state.unsubOrdersListener) {
      try {
        state.unsubOrdersListener()
      } catch (error) {
        console.warn('Error unsubscribing existing orders listener:', error)
      }
    }

    if (state.unsubOrdersItemListener) {
      try {
        state.unsubOrdersItemListener()
      } catch (error) {
        console.warn(
          'Error unsubscribing existing orders item listener:',
          error
        )
      }
    }

    commit('setLoading', true)

    try {
      const ordersQuery = query(
        ordersCollection,
        where('menu_id', '==', menuId)
      )

      const unsubOrdersListener = onSnapshot(
        ordersQuery,
        async snapshot => {
          try {
            console.log(
              `Processing ${snapshot.docs.length} orders for menu ${menuId}`
            )
            const { orders, rawOrders } = await processOrderSnapshots(snapshot)
            console.log(`Processed orders with user data:`, orders.length)
            commit('setOrders', orders)
            commit('setRawOrders', rawOrders)
            commit('setLoading', false)
          } catch (error) {
            console.error('Error processing orders snapshot:', error)
            // Fallback to basic processing without user data
            const basicOrders = []
            const basicRawOrders = []
            snapshot.forEach(doc => {
              const orderData = doc.data()
              const order = {
                ...orderData,
                id: doc.id,
                user_display_name:
                  orderData.user_display_name || 'Unknown User',
              }
              basicOrders.push(order)
              basicRawOrders.push(order)
            })
            commit('setOrders', basicOrders)
            commit('setRawOrders', basicRawOrders)
            commit('setLoading', false)
          }
        },
        error => {
          console.error('Error listening to orders:', error)
          commit('setLoading', false)
          throw new Error(`Failed to listen to orders: ${error.message}`)
        }
      )

      commit('setUnsubOrdersListener', unsubOrdersListener)
    } catch (error) {
      console.error('Error setting up orders listener:', error)
      throw error
    }
  },

  async updateOrder({ commit }, payload) {
    // Validate required parameters
    const { orderId, type, amount = 1 } = payload

    if (!orderId) {
      throw new Error('Order ID is required')
    }

    if (!type) {
      throw new Error('Operation type is required')
    }

    // Validate operation type and amount
    const validTypes = ['add', 'minus', 'set']
    if (!validTypes.includes(type)) {
      throw new Error(
        `Invalid operation type '${type}'. Must be one of: ${validTypes.join(', ')}`
      )
    }

    if (typeof amount !== 'number' || amount < 0) {
      throw new Error('Amount must be a non-negative number')
    }

    const orderDocRef = doc(db, 'orders', orderId)

    try {
      const result = await runTransaction(db, async transaction => {
        const orderDoc = await transaction.get(orderDocRef)

        if (!orderDoc.exists()) {
          throw new Error(`Order document with ID ${orderId} does not exist`)
        }

        const currentQuantity = orderDoc.data().quantity || 0
        let newQuantity = currentQuantity

        // Calculate new quantity based on operation type
        switch (type) {
          case 'add':
            newQuantity = currentQuantity + amount
            break
          case 'minus':
            newQuantity = Math.max(0, currentQuantity - amount)
            break
          case 'set':
            newQuantity = Math.max(0, amount)
            break
        }

        // Prevent unnecessary updates if quantity hasn't changed
        if (newQuantity === currentQuantity) {
          console.log(
            `No change needed for order ${orderId}: quantity already ${currentQuantity}`
          )
          return {
            newQuantity: currentQuantity,
            oldQuantity: currentQuantity,
            orderId,
            changed: false,
          }
        }

        // Handle edge case: if decrementing would result in 0, optionally delete the order
        const shouldDeleteZeroQuantity =
          payload.deleteIfZero && newQuantity === 0

        if (shouldDeleteZeroQuantity) {
          transaction.delete(orderDocRef)
          console.log(`Deleted order ${orderId} due to zero quantity`)
          return {
            newQuantity: 0,
            oldQuantity: currentQuantity,
            orderId,
            deleted: true,
            changed: true,
          }
        }

        // Update the order with new quantity
        const updateData = {
          quantity: newQuantity,
          updated_at: new Date().toISOString(),
        }

        // Add operation metadata for audit trail
        updateData.last_operation = {
          type,
          amount,
          previous_quantity: currentQuantity,
          timestamp: new Date().toISOString(),
        }

        transaction.update(orderDocRef, updateData)

        console.log(
          `Updated order ${orderId}: ${currentQuantity} → ${newQuantity} (${type} ${amount})`
        )

        return {
          newQuantity,
          oldQuantity: currentQuantity,
          orderId,
          changed: true,
          operation: type,
          amount,
        }
      })

      // Emit success event for potential UI feedback
      if (result.changed) {
        // Could be used by components to show success messages
        console.log('Order updated successfully:', result)
      }

      return result
    } catch (error) {
      const errorMessage = `Failed to update order ${orderId}: ${error.message}`
      console.error(errorMessage, {
        payload,
        error,
        timestamp: new Date().toISOString(),
      })

      // Re-throw with more context
      const enhancedError = new Error(errorMessage)
      enhancedError.originalError = error
      enhancedError.orderId = orderId
      enhancedError.operation = type
      enhancedError.amount = amount

      throw enhancedError
    }
  },

  // Convenience methods for common operations
  async incrementOrderQuantity({ dispatch }, { orderId, amount = 1 }) {
    return dispatch('updateOrder', { orderId, type: 'add', amount })
  },

  async decrementOrderQuantity(
    { dispatch },
    { orderId, amount = 1, deleteIfZero = false }
  ) {
    return dispatch('updateOrder', {
      orderId,
      type: 'minus',
      amount,
      deleteIfZero,
    })
  },

  async setOrderQuantity({ dispatch }, { orderId, quantity }) {
    return dispatch('updateOrder', { orderId, type: 'set', amount: quantity })
  },

  async deleteOrder({ commit }, orderId) {
    if (!orderId) {
      throw new Error('Order ID is required')
    }

    const orderDocRef = doc(db, 'orders', orderId)

    try {
      await runTransaction(db, async transaction => {
        const orderDoc = await transaction.get(orderDocRef)

        if (!orderDoc.exists()) {
          throw new Error(`Order document with ID ${orderId} does not exist`)
        }

        transaction.delete(orderDocRef)
      })

      console.log(`Successfully deleted order ${orderId}`)
      return { orderId, deleted: true }
    } catch (error) {
      const errorMessage = `Failed to delete order ${orderId}: ${error.message}`
      console.error(errorMessage, { orderId, error })
      throw new Error(errorMessage)
    }
  },

  unsubOrdersListener({ state, commit }) {
    if (state.unsubOrdersListener) {
      try {
        state.unsubOrdersListener()
        commit('setUnsubOrdersListener', null)
        console.log('Orders listener unsubscribed successfully')
      } catch (error) {
        console.error('Error unsubscribing from orders listener:', error)
      }
    }
    commit('clearItemsState')
  },

  // Clear orders listeners and state during sign out
  clearState({ commit, state, dispatch }) {
    console.log('Clearing orders state and listeners...')

    // Use existing unsubscribe actions
    try {
      dispatch('unsubOrdersListener')
    } catch (error) {
      console.error('Error unsubscribing orders listeners:', error)
    }

    // Clear state
    commit('setOrders', [])
    commit('setOrder', {})
    commit('setItemsState', [])
    commit('setUnsubOrdersListener', null)
    commit('setUnsubOrdersItemListener', null)
  },

  // Clear only the data (for sign out)
  clearData({ commit }) {
    commit('setOrders', [])
    commit('setRawOrders', [])
    commit('setLoading', false)
  },

  // Clear only the listeners (for component unmount)
  clearListeners({ state, commit }) {
    if (state.unsubOrdersListener) {
      try {
        state.unsubOrdersListener()
        commit('setUnsubOrdersListener', null)
        console.log('Orders listeners cleared')
      } catch (error) {
        console.error('Error clearing orders listeners:', error)
      }
    }
    if (state.unsubOrdersItemListener) {
      try {
        state.unsubOrdersItemListener()
        commit('setUnsubOrdersItemListener', null)
      } catch (error) {
        console.error('Error clearing orders item listeners:', error)
      }
    }
  },
}

const mutations = {
  setOrders(state, orders) {
    state.orders = orders
  },
  setRawOrders(state, rawOrders) {
    state.rawOrders = rawOrders
  },
  clearOrdersState(state) {
    state.orders = []
    state.rawOrders = []
  },
  setUnsubOrdersListener(state, data) {
    state.unsubOrdersListener = data
  },
  setUnsubOrdersItemListener(state, data) {
    state.unsubOrdersItemListener = data
  },
  setLoading(state, loading) {
    state.loading = loading
  },
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
}
