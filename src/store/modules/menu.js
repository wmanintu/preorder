/* eslint-disable no-unused-vars */
import menuApi from '../../api/menu.js'
import logApi from '../../api/log.js'
import { menusCollection, db } from '../../config/firebase'
import { query, orderBy, onSnapshot, doc, where } from 'firebase/firestore'

// initial state
const state = {
  menus: [],
  loading: false, // For menus list loading
  menuLoading: false, // For single menu loading
  menu: {
    id: '',
    data: {
      name: '',
      desc: '',
    },
  },
  unsubMenuOne: null,
  unsubMenuTwo: null,
}

// getters
const getters = {
  getMenus(state) {
    return state.menus
  },
  getMenu(state) {
    return state.menu
  },
  isLoading(state) {
    return state.loading
  },
  isMenuLoading(state) {
    return state.menuLoading
  },
  isMenuActive(state) {
    return state.menu?.data?.active === true
  },
}

// actions
const actions = {
  async createMenu({ commit, rootGetters }, data) {
    try {
      // Get current user for created_by field
      const currentUser = rootGetters['Users/getUser']
      console.log('Store: Current user from rootGetters:', currentUser)

      if (!currentUser) {
        console.error('Store: No user found in rootGetters')
        throw new Error('User must be authenticated to create a menu')
      }

      // Prepare menu data with new schema
      const menuData = {
        title: data.title || '',
        description: data.description || '', // Ensure description is never undefined
        active: data.active !== undefined ? data.active : true,
        created_by: currentUser.uid,
      }

      console.log('Store: Prepared menu data:', menuData)

      // Create the menu
      let docRef = await menuApi.createMenu(menuData)
      console.log('Store: Response from API createMenu:', docRef)

      // Check if the response is an error object
      if (docRef instanceof Error) {
        throw docRef
      }

      // Log the menu creation
      if (docRef && docRef.id) {
        console.log('Store: Menu created successfully with ID:', docRef.id)
        try {
          await logApi.createLog({
            action_type: 'menu_created',
            details: {
              menu_id: docRef.id,
              menu_title: menuData.title,
              menu_description: menuData.description,
            },
            user_id: currentUser.uid,
          })
        } catch (logError) {
          console.error('Failed to log menu creation:', logError)
          // Don't throw here as the menu was created successfully
        }
      } else {
        console.error('Store: Invalid docRef received:', docRef)
        throw new Error('Invalid response from Firestore')
      }

      return docRef
    } catch (error) {
      console.error('Error creating menu:', error)
      throw error
    }
  },
  setMenusListener({ commit }) {
    commit('setLoading', true)

    // Create query to get only active menus
    // Use created_date for new schema, fallback to timestamp for legacy
    const menusQuery = query(menusCollection, orderBy('created_date', 'desc'))

    let unsubMenuOne = onSnapshot(
      menusQuery,
      snapshot => {
        let menus = []
        snapshot.forEach(doc => {
          const data = doc.data()

          menus.push({ id: doc.id, data })
        })
        commit('setMenus', menus)
        commit('setLoading', false)
      },
      error => {
        console.log('Error with active menus query using created_date:', error)

        // Fallback: Try with timestamp ordering for backward compatibility
        const fallbackQuery = query(
          menusCollection,
          where('active', '==', true),
          orderBy('timestamp', 'desc')
        )

        let fallbackUnsub = onSnapshot(
          fallbackQuery,
          snapshot => {
            let menus = []
            snapshot.forEach(doc => {
              const data = doc.data()

              menus.push({ id: doc.id, data })
            })
            commit('setMenus', menus)
            commit('setLoading', false)
          },
          fallbackError => {
            console.error(
              'Error loading active menus with fallback:',
              fallbackError
            )

            // Final fallback: Get all menus and filter client-side
            const allMenusQuery = query(
              menusCollection,
              orderBy('created_date', 'desc')
            )
            let finalUnsub = onSnapshot(
              allMenusQuery,
              snapshot => {
                let menus = []
                snapshot.forEach(doc => {
                  const data = doc.data()

                  menus.push({ id: doc.id, data })
                })
                commit('setMenus', menus)
                commit('setLoading', false)
              },
              finalError => {
                console.error('Final fallback error loading menus:', finalError)
                commit('setLoading', false)
              }
            )
            commit('setUnsubMenuOne', finalUnsub)
            return
          }
        )
        commit('setUnsubMenuOne', fallbackUnsub)
        return
      }
    )
    commit('setUnsubMenuOne', unsubMenuOne)
  },
  unsubMenusListener({ state }) {
    if (state.unsubMenuOne && typeof state.unsubMenuOne === 'function') {
      state.unsubMenuOne()
    }
  },
  unsubMenuListener({ state }) {
    if (state.unsubMenuTwo && typeof state.unsubMenuTwo === 'function') {
      state.unsubMenuTwo()
    }
  },
  setMenuListener({ commit }, menuId) {
    // Set menu loading state to true
    commit('setMenuLoading', true)

    const menuDocRef = doc(db, 'menus', menuId)
    let unsubMenuTwo = onSnapshot(
      menuDocRef,
      {
        includeMetadataChanges: true,
      },
      doc => {
        commit('setMenu', { id: doc.id, data: doc.data() })
        commit('setMenuLoading', false) // Set loading state to false when data is received
      },
      error => {
        console.error('Error loading menu:', error)
        commit('setMenuLoading', false) // Set loading state to false on error
      }
    )
    commit('setUnsubMenuTwo', unsubMenuTwo)
  },

  // Clear menu state (to be called when component is unmounted)
  clearMenu({ commit }) {
    commit('setMenu', {
      id: '',
      data: {
        name: '',
        desc: '',
      },
    })
  },
  removeMenuListener({ commit }, menuId) {
    const menuDocRef = doc(db, 'menus', menuId)
    var unsubscribe = onSnapshot(menuDocRef, function () {})
    unsubscribe()
  },
  async updateMenu({ commit, rootGetters }, { id, data }) {
    try {
      // Get current user for updated_by field
      const currentUser = rootGetters['Users/getUser']
      if (!currentUser) {
        throw new Error('User must be authenticated to update a menu')
      }

      // Prepare menu data with new schema
      const menuData = {
        title: data.title,
        description: data.description,
        active: data.active !== undefined ? data.active : true,
        updated_by: currentUser.uid,
        updated_date: new Date(),
      }

      // Update the menu
      let result = await menuApi.updateMenu(id, menuData)

      // Log the menu update
      if (result && result.success) {
        try {
          await logApi.createLog({
            action_type: 'menu_updated',
            details: {
              menu_id: id,
              menu_title: menuData.title,
              menu_description: menuData.description,
            },
            user_id: currentUser.uid,
          })
        } catch (logError) {
          console.error('Failed to log menu update:', logError)
          // Don't throw here as the menu was updated successfully
        }
      }

      return result
    } catch (error) {
      console.error('Error updating menu:', error)
      throw error
    }
  },

  async deactivateMenu({ commit, rootGetters }, menuId) {
    try {
      // Get current user for updated_by field
      const currentUser = rootGetters['Users/getUser']
      console.log('Store: Current user from rootGetters:', currentUser)

      if (!currentUser) {
        console.error('Store: No user found in rootGetters')
        throw new Error('User must be authenticated to deactivate a menu')
      }

      // Prepare deactivation data - only update active status and update info
      const deactivationData = {
        active: false,
        updated_date: new Date(),
        updated_by: currentUser.uid,
      }

      console.log('Store: Deactivating menu with data:', deactivationData)

      // Use the menu API to update only status fields
      const result = await menuApi.updateMenuStatus(menuId, deactivationData)
      console.log('Store: Response from API deactivateMenu:', result)

      // Check if the response is an error object
      if (result instanceof Error) {
        throw result
      }

      // Log the menu deactivation
      if (result && result.success) {
        console.log('Store: Menu deactivated successfully with ID:', menuId)
        try {
          await logApi.createLog({
            action_type: 'menu_deactivated',
            details: {
              menu_id: menuId,
            },
            user_id: currentUser.uid,
          })
        } catch (logError) {
          console.error('Failed to log menu deactivation:', logError)
          // Don't throw here as the menu was deactivated successfully
        }
      } else {
        console.error('Store: Invalid result received:', result)
        throw new Error('Invalid response from deactivation')
      }

      return result
    } catch (error) {
      console.error('Error deactivating menu:', error)
      throw error
    }
  },

  async reactivateMenu({ commit, rootGetters }, menuId) {
    try {
      // Get current user for updated_by field
      const currentUser = rootGetters['Users/getUser']
      console.log('Store: Current user from rootGetters:', currentUser)

      if (!currentUser) {
        console.error('Store: No user found in rootGetters')
        throw new Error('User must be authenticated to reactivate a menu')
      }

      // Prepare reactivation data - update active status and update info
      const reactivationData = {
        active: true,
        updated_date: new Date(),
        updated_by: currentUser.uid,
      }

      console.log('Store: Reactivating menu with data:', reactivationData)

      // Use the menu API to update only status fields
      const result = await menuApi.updateMenuStatus(menuId, reactivationData)
      console.log('Store: Response from API reactivateMenu:', result)

      // Check if the response is an error object
      if (result instanceof Error) {
        throw result
      }

      // Log the menu reactivation
      if (result && result.success) {
        console.log('Store: Menu reactivated successfully with ID:', menuId)
        try {
          await logApi.createLog({
            action_type: 'menu_reactivated',
            details: {
              menu_id: menuId,
            },
            user_id: currentUser.uid,
          })
        } catch (logError) {
          console.error('Failed to log menu reactivation:', logError)
          // Don't throw here as the menu was reactivated successfully
        }
      } else {
        console.error('Store: Invalid result received:', result)
        throw new Error('Invalid response from reactivation')
      }

      return result
    } catch (error) {
      console.error('Error reactivating menu:', error)
      throw error
    }
  },

  // Clear menu listeners and state during sign out
  clearState({ commit, state }) {
    console.log('Clearing menu state and listeners...')

    // Unsubscribe from active listeners
    if (state.unsubMenuOne) {
      try {
        state.unsubMenuOne()
        console.log('Menu listener 1 unsubscribed')
      } catch (error) {
        console.error('Error unsubscribing menu listener 1:', error)
      }
    }

    if (state.unsubMenuTwo) {
      try {
        state.unsubMenuTwo()
        console.log('Menu listener 2 unsubscribed')
      } catch (error) {
        console.error('Error unsubscribing menu listener 2:', error)
      }
    }

    // Clear state
    commit('setMenus', [])
    commit('setMenu', { id: '', data: { name: '', desc: '' } })
    commit('setLoading', false)
    commit('setMenuLoading', false)
    commit('setUnsubMenuOne', null)
    commit('setUnsubMenuTwo', null)
  },

  // Clear only data during sign out (listeners remain active since DB is publicly readable)
  clearData({ commit }) {
    console.log('Clearing menu data...')

    // Clear state data only, keep listeners active
    commit('setMenus', [])
    commit('setMenu', { id: '', data: { name: '', desc: '' } })
    commit('setLoading', false)
    commit('setMenuLoading', false)
  },

  // Clear listeners during component unmount
  clearListeners({ commit, state }) {
    console.log('Clearing menu listeners...')

    // Unsubscribe from active listeners
    if (state.unsubMenuOne) {
      try {
        state.unsubMenuOne()
        console.log('Menu listener 1 unsubscribed')
      } catch (error) {
        console.error('Error unsubscribing menu listener 1:', error)
      }
    }

    if (state.unsubMenuTwo) {
      try {
        state.unsubMenuTwo()
        console.log('Menu listener 2 unsubscribed')
      } catch (error) {
        console.error('Error unsubscribing menu listener 2:', error)
      }
    }

    // Clear listener references
    commit('setUnsubMenuOne', null)
    commit('setUnsubMenuTwo', null)
  },
}

// mutations
const mutations = {
  setMenus(state, menus) {
    state.menus = menus
  },
  setLoading(state, loading) {
    state.loading = loading
  },
  setMenuLoading(state, loading) {
    state.menuLoading = loading
  },
  addedMenu(state, newMenu) {
    state.menus.unshift(newMenu)
  },
  modifiedMenu(state, newMenu) {
    let index = state.menus.findIndex(element => element.id === newMenu.id)
    state.menus[index] = Object.assign(state.menus[index], newMenu)
  },
  removedMenu(state, menuId) {
    let index = state.menus.findIndex(element => element.id === menuId)
    state.menus.splice(index, 1)
  },
  setMenu(state, menu) {
    state.menu = menu
  },
  setUnsubMenuOne(state, data) {
    state.unsubMenuOne = data
  },
  setUnsubMenuTwo(state, data) {
    state.unsubMenuTwo = data
  },
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
}
