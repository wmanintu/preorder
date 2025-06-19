/* eslint-disable no-unused-vars */
import menuApi from '../../api/menu.js'
import logApi from '../../api/log.js'
import { menusCollection, db } from '../../config/firebase'
import { query, orderBy, onSnapshot, doc } from 'firebase/firestore'

// initial state
const state = {
  menus: [],
  loading: false,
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
    // Use created_date for new schema, fallback to timestamp for legacy
    const menusQuery = query(menusCollection, orderBy('created_date', 'desc'))
    let unsubMenuOne = onSnapshot(
      menusQuery,
      snapshot => {
        let menus = []
        snapshot.forEach(doc => {
          menus.push({ id: doc.id, data: doc.data() })
        })
        commit('setMenus', menus)
        commit('setLoading', false)
      },
      error => {
        console.log(
          'Error with created_date ordering, trying timestamp:',
          error
        )
        // Fallback to timestamp ordering for backward compatibility
        const fallbackQuery = query(
          menusCollection,
          orderBy('timestamp', 'desc')
        )
        let fallbackUnsub = onSnapshot(
          fallbackQuery,
          snapshot => {
            let menus = []
            snapshot.forEach(doc => {
              menus.push({ id: doc.id, data: doc.data() })
            })
            commit('setMenus', menus)
            commit('setLoading', false)
          },
          fallbackError => {
            console.error('Error loading menus:', fallbackError)
            commit('setLoading', false)
          }
        )
        commit('setUnsubMenuOne', fallbackUnsub)
        return
      }
    )
    commit('setUnsubMenuOne', unsubMenuOne)
  },
  unsubMenusListener({ state }) {
    state.unsubMenuOne()
  },
  unsubMenuListener({ state }) {
    state.unsubMenuTwo()
  },
  setMenuListener({ commit }, menuId) {
    const menuDocRef = doc(db, 'menus', menuId)
    let unsubMenuTwo = onSnapshot(
      menuDocRef,
      {
        includeMetadataChanges: true,
      },
      doc => {
        commit('setMenu', { id: doc.id, data: doc.data() })
      }
    )
    commit('setUnsubMenuTwo', unsubMenuTwo)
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
}

// mutations
const mutations = {
  setMenus(state, menus) {
    state.menus = menus
  },
  setLoading(state, loading) {
    state.loading = loading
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
