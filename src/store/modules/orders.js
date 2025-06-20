import ordersApi from '../../api/order.js'
import { db, ordersCollection } from '../../config/firebase.js'
import {
  query,
  where,
  onSnapshot,
  doc,
  runTransaction,
} from 'firebase/firestore'

// Helper functions
const calculateNewQuantity = (currentQuantity, operationType) => {
  switch (operationType) {
    case 'add':
      return currentQuantity + 1
    case 'minus':
      return Math.max(0, currentQuantity - 1)
    default:
      throw new Error(`Invalid operation type: ${operationType}`)
  }
}

const processOrderSnapshots = snapshot => {
  const orders = []

  snapshot.forEach(doc => {
    const orderData = doc.data()
    const existingOrderIndex = orders.findIndex(
      order => order.user_id === orderData.user_id
    )

    if (existingOrderIndex >= 0) {
      orders[existingOrderIndex].item_id_list.push({
        item_id: orderData.item_id,
        quantity: orderData.quantity,
      })
    } else {
      const order = {
        ...orderData,
        item_id_list: [
          {
            item_id: orderData.item_id,
            quantity: orderData.quantity,
          },
        ],
      }
      orders.push(order)
    }
  })

  return orders
}

const state = {
  orders: [],
  unsubOrdersListener: null,
  unsubOrdersItemListener: null,
}

const getters = {
  getOrders(state) {
    return state.orders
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

    try {
      const ordersQuery = query(
        ordersCollection,
        where('menu_id', '==', menuId)
      )

      const unsubOrdersListener = onSnapshot(
        ordersQuery,
        snapshot => {
          const orders = processOrderSnapshots(snapshot)
          commit('setOrders', orders)
        },
        error => {
          console.error('Error listening to orders:', error)
          throw new Error(`Failed to listen to orders: ${error.message}`)
        }
      )

      commit('setUnsubOrdersListener', unsubOrdersListener)
    } catch (error) {
      console.error('Error setting up orders listener:', error)
      throw error
    }
  },

  async updateOrder(_, payload) {
    if (!payload.orderId || !payload.type) {
      throw new Error('Order ID and operation type are required')
    }

    if (!['add', 'minus'].includes(payload.type)) {
      throw new Error("Invalid operation type. Must be 'add' or 'minus'")
    }

    const orderDocRef = doc(db, 'orders', payload.orderId)

    try {
      const result = await runTransaction(db, async transaction => {
        const orderDoc = await transaction.get(orderDocRef)

        if (!orderDoc.exists()) {
          throw new Error(
            `Order document with ID ${payload.orderId} does not exist`
          )
        }

        const currentQuantity = orderDoc.data().quantity || 0
        const newQuantity = calculateNewQuantity(currentQuantity, payload.type)

        transaction.update(orderDocRef, {
          quantity: newQuantity,
          updated_at: new Date().toISOString(),
        })

        return { newQuantity, orderId: payload.orderId }
      })

      return result
    } catch (error) {
      const errorMessage = `Failed to update order ${payload.orderId}: ${error.message}`
      console.error(errorMessage, { payload, error })
      throw new Error(errorMessage)
    }
  },
}

const mutations = {
  setOrders(state, orders) {
    state.orders = orders
  },
  clearOrdersState(state) {
    state.orders = []
  },
  setUnsubOrdersListener(state, data) {
    state.unsubOrdersListener = data
  },
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
}
