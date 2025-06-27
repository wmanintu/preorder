// initial state
const state = {
  user: null,
  loading: false,
}

const getters = {
  getUser: state => state.user,
  getLoading: state => state.loading,
}

const actions = {
  setUser({ commit }, user) {
    commit('setUser', user)
  },
  setLoading({ commit }, flag) {
    commit('setLoading', flag)
  },
  clearUser({ commit }) {
    commit('setUser', null)
    commit('setLoading', false)
  },
  clearState({ commit }) {
    commit('setUser', null)
    commit('setLoading', false)
  },
}

const mutations = {
  setUser(state, user) {
    state.user = user
  },
  setLoading(state, flag) {
    state.loading = flag
  },
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
}
