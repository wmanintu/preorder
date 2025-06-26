/* eslint-disable no-unused-vars */

/* 
NOTE: Item collection
created_by: reference to user document
created_date: timestamp
menu_id: reference to menu document
name: string
updated_date: timestamp (optional)
*/
import item from '../../api/item.js'
import itemApi from '../../api/item.js'
import orderApi from '../../api/order.js'
import { db, auth, itemsCollection } from '../../config/firebase'
import {
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  deleteDoc,
} from 'firebase/firestore'

// initial state
const state = {
  items: [],
  unsubItems: null,
  loading: false,
}

// getters
const getters = {
  getItems(state) {
    return state.items
  },

  isLoading(state) {
    return state.loading
  },

  UserMenuItems(state, getters, rootState) {
    // Early return if no user is logged in
    const currentUser = rootState.Users.user
    const rawOrders = rootState.Orders.rawOrders || []

    if (!currentUser?.uid) {
      // For logged out users, still show items with users who ordered them
      return state.items.map(item => {
        // Get all users who ordered this item with quantity > 0
        const usersWhoOrdered = rawOrders
          .filter(order => order.item_id === item.id && order.quantity > 0)
          .map(order => ({
            user_id: order.user_id,
            user_display_name:
              order.user?.displayName ||
              order.user_display_name ||
              'Unknown User',
            user_email: order.user?.email || 'unknown@example.com',
            quantity: order.quantity,
            order_id: order.id,
          }))

        return {
          ...item,
          quantity: 0,
          order_id: null,
          user_id: null,
          inCart: false,
          usersWhoOrdered,
        }
      })
    }

    const userId = currentUser.uid

    // Create a quantity lookup map for O(1) access using rawOrders
    const quantityMap = new Map()
    const orderIdMap = new Map()

    rawOrders.forEach(order => {
      if (order.user_id === userId) {
        quantityMap.set(order.item_id, order.quantity || 0)
        orderIdMap.set(order.item_id, order.id)
      }
    })

    // Map items with cart information and users who ordered
    return state.items
      .map(item => {
        const quantity = quantityMap.get(item.id) || 0
        const order_id = orderIdMap.get(item.id) || null

        // Get all users who ordered this item with quantity > 0
        const usersWhoOrdered = rawOrders
          .filter(order => order.item_id === item.id && order.quantity > 0)
          .map(order => ({
            user_id: order.user_id,
            user_display_name:
              order.user?.displayName ||
              order.user_display_name ||
              'Unknown User',
            user_email: order.user?.email || 'unknown@example.com',
            quantity: order.quantity,
            order_id: order.id,
          }))

        return {
          ...item,
          quantity,
          order_id,
          user_id: userId,
          inCart: quantity > 0,
          usersWhoOrdered,
        }
      })
      .filter(item => item.active) // Filter out inactive items
  },

  MenuItemsWithOrderSummary(state, getters, rootState) {
    const rawOrders = rootState.Orders.rawOrders || []

    // Map items with order summary information
    return state.items
      .filter(item => item.active) // Only include active items
      .map(item => {
        // Get all orders for this item (regardless of user)
        const itemOrders = rawOrders.filter(
          order => order.item_id === item.id && order.quantity > 0
        )

        // Calculate total quantity across all users
        const totalQuantity = itemOrders.reduce(
          (sum, order) => sum + (order.quantity || 0),
          0
        )

        // Get detailed list of users who ordered with their quantities
        const usersWhoOrdered = itemOrders.map(order => ({
          user_id: order.user_id,
          user_display_name:
            order.user?.displayName ||
            order.user_display_name ||
            'Unknown User',
          user_email: order.user?.email || 'unknown@example.com',
          quantity: order.quantity,
          order_id: order.id,
          order_date: order.created_date || order.timestamp,
        }))

        // Sort users by order date (most recent first)
        usersWhoOrdered.sort((a, b) => {
          const dateA = a.order_date?.seconds
            ? new Date(a.order_date.seconds * 1000)
            : new Date(a.order_date || 0)
          const dateB = b.order_date?.seconds
            ? new Date(b.order_date.seconds * 1000)
            : new Date(b.order_date || 0)
          return dateB - dateA
        })

        return {
          ...item,
          totalQuantity,
          usersWhoOrdered,
          orderCount: usersWhoOrdered.length, // Number of individual orders
          hasOrders: totalQuantity > 0,
        }
      })
      .sort((a, b) => {
        // Sort by total quantity (highest first), then by item name
        if (b.totalQuantity !== a.totalQuantity) {
          return b.totalQuantity - a.totalQuantity
        }
        return (a.name || '').localeCompare(b.name || '')
      })
  },

  MenuOrdersByUser(state, getters, rootState) {
    return menuId => {
      const rawOrders = rootState.Orders.rawOrders || []

      // Filter orders for the specific menu and active items only
      const menuOrders = rawOrders.filter(order => {
        const item = state.items.find(item => item.id === order.item_id)
        return (
          item && item.menu_id === menuId && item.active && order.quantity > 0
        )
      })

      // Group orders by user
      const userOrdersMap = new Map()

      menuOrders.forEach(order => {
        const userId = order.user_id

        if (!userOrdersMap.has(userId)) {
          userOrdersMap.set(userId, {
            user_id: userId,
            user_display_name:
              order.user?.displayName ||
              order.user_display_name ||
              'Unknown User',
            user_email: order.user?.email || 'unknown@example.com',
            total_quantity: 0,
            total_items: 0,
            items_ordered: [],
          })
        }

        const userOrder = userOrdersMap.get(userId)

        // Find the item details
        const item = state.items.find(item => item.id === order.item_id)

        if (item) {
          userOrder.items_ordered.push({
            item_id: order.item_id,
            item_name: item.name,
            quantity: order.quantity,
            order_id: order.id,
            order_date: order.created_date || order.timestamp,
          })

          userOrder.total_quantity += order.quantity
          userOrder.total_items += 1
        }
      })

      // Convert Map to Array and sort
      const usersWithOrders = Array.from(userOrdersMap.values())
        .map(user => ({
          ...user,
          // Sort items by order date (most recent first)
          items_ordered: user.items_ordered.sort((a, b) => {
            const dateA = a.order_date?.seconds
              ? new Date(a.order_date.seconds * 1000)
              : new Date(a.order_date || 0)
            const dateB = b.order_date?.seconds
              ? new Date(b.order_date.seconds * 1000)
              : new Date(b.order_date || 0)
            return dateB - dateA
          }),
        }))
        .sort((a, b) => {
          // Sort users by total quantity (highest first), then by name
          if (b.total_quantity !== a.total_quantity) {
            return b.total_quantity - a.total_quantity
          }
          return (a.user_display_name || '').localeCompare(
            b.user_display_name || ''
          )
        })

      return usersWithOrders
    }
  },
}

const findMatchingItemId = (doc, items) => {
  let matchIndex = items.findIndex(item => item.id === doc.item_id)
  return matchIndex
}

// actions
const actions = {
  setItemsListener({ commit, state }, menuId) {
    // Clean up existing listener if it exists
    if (state.unsubItems) {
      try {
        state.unsubItems()
        commit('setUnsubItems', null)
      } catch (error) {
        console.warn('Error cleaning up existing items listener:', error)
      }
    }

    // Validate menuId
    if (!menuId) {
      console.error('Menu ID is required for setItemsListener')
      return
    }

    // Set loading state if you have one
    commit('setLoading', true)

    try {
      const itemsQuery = query(
        itemsCollection,
        where('menu_id', '==', menuId),
        orderBy('name', 'asc') // Using 'name' as per current schema
      )

      const unsubItems = onSnapshot(
        itemsQuery,
        snapshot => {
          const items = []

          snapshot.forEach(doc => {
            if (doc.exists()) {
              const itemData = doc.data()
              const item = {
                id: doc.id,
                ...itemData,
                // Initialize default values for consistency
                consumers: itemData.consumers || [],
                amount: itemData.amount || 0,
              }
              items.push(item)
            }
          })

          console.log(`Loaded ${items.length} items for menu ${menuId}`)
          commit('setItems', items)
          commit('setLoading', false)
        },
        error => {
          console.error('Error loading items:', error)
          commit('setLoading', false)
          // You might want to commit an error state here
          // commit('setItemsError', error.message)
        }
      )

      commit('setUnsubItems', unsubItems)
    } catch (error) {
      console.error('Error setting up items listener:', error)
      commit('setLoading', false)
      // commit('setItemsError', error.message)
    }
  },

  unsubItemsListener({ state, commit }) {
    if (state.unsubItems) {
      try {
        state.unsubItems()
        commit('setUnsubItems', null)
        console.log('Items listener unsubscribed successfully')
      } catch (error) {
        console.error('Error unsubscribing from items listener:', error)
      }
    }
    commit('clearItemsState')
  },

  // Clear only the data (for sign out)
  clearData({ commit }) {
    commit('setItems', [])
    commit('setLoading', false)
  },

  // Clear only the listeners (for component unmount)
  clearListeners({ state, commit }) {
    if (state.unsubItems) {
      try {
        state.unsubItems()
        commit('setUnsubItems', null)
        console.log('Items listeners cleared')
      } catch (error) {
        console.error('Error clearing items listeners:', error)
      }
    }
  },

  // Clear both data and listeners (legacy, for backward compatibility)
  clearState({ dispatch }) {
    dispatch('clearData')
    dispatch('clearListeners')
  },
  async createItem({ commit }, data) {
    try {
      // Validate required fields
      if (!data.menu_id) {
        throw new Error('menu_id is required')
      }
      if (!data.item_name && !data.name) {
        throw new Error('item_name or name is required')
      }

      // Prepare item data with current timestamp
      const itemData = {
        ...data,
        created_date: new Date(),
        timestamp: Date.now(), // Keep for backward compatibility
      }

      const docRef = await itemApi.createItem(itemData)
      console.log('Item created successfully:', docRef.id)
      return docRef
    } catch (error) {
      console.error('Error creating item:', error)
      throw error // Re-throw to allow component to handle
    }
  },

  async updateItem({ commit }, { id, data }) {
    try {
      // Validate required fields
      if (!id) {
        throw new Error('Item ID is required')
      }

      // Prepare update data with current timestamp
      const updateData = {
        ...data,
        updated_date: new Date(),
      }

      await itemApi.updateItem(id, updateData)
      console.log('Item updated successfully:', id)

      // The real-time listener will handle updating the state
      return { id, ...updateData }
    } catch (error) {
      console.error('Error updating item:', error)
      throw error
    }
  },

  async deleteItem({ commit }, itemId) {
    try {
      // Validate required fields
      if (!itemId) {
        throw new Error('Item ID is required')
      }

      // Step 1: Deactivate the item (set active: false)
      await itemApi.deactivateItem(itemId)
      console.log('Item deactivated successfully:', itemId)

      // Step 2: Deactivate all orders containing this item
      const result = await orderApi.deactivateOrdersByItemId(itemId)
      console.log(
        `Deactivated ${result.deactivatedOrdersCount} orders for item ${itemId}`
      )

      // The real-time listener will handle updating the state
      return {
        itemId,
        deactivatedOrdersCount: result.deactivatedOrdersCount,
      }
    } catch (error) {
      console.error('Error deactivating item and orders:', error)
      throw error
    }
  },

  // Clear items listeners and state during sign out
  clearState({ commit, state }) {
    console.log('Clearing items state and listeners...')

    // Unsubscribe from active listeners
    if (state.unsubItems) {
      try {
        state.unsubItems()
        console.log('Items listener unsubscribed')
      } catch (error) {
        console.error('Error unsubscribing items listener:', error)
      }
    }

    // Clear state
    commit('setItems', [])
    commit('setLoading', false)
    commit('setUnsubItems', null)
  },
}

// mutations
const mutations = {
  setItems(state, items) {
    // Ensure items is always an array
    state.items = Array.isArray(items) ? items : []
  },

  clearItemsState(state) {
    state.items = []
    // Clear any error states if you add them later
    // state.itemsError = null
  },

  setUnsubItems(state, unsubscriber) {
    state.unsubItems = unsubscriber
  },

  setLoading(state, loading) {
    state.loading = loading
  },

  // Optional: Add individual item mutations for real-time updates
  addItem(state, item) {
    if (item && item.id) {
      const existingIndex = state.items.findIndex(i => i.id === item.id)
      if (existingIndex === -1) {
        state.items.push(item)
      }
    }
  },

  updateItem(state, updatedItem) {
    if (updatedItem && updatedItem.id) {
      const index = state.items.findIndex(item => item.id === updatedItem.id)
      if (index !== -1) {
        state.items[index] = { ...state.items[index], ...updatedItem }
      }
    }
  },

  removeItem(state, itemId) {
    state.items = state.items.filter(item => item.id !== itemId)
  },
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
}
