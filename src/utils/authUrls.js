/**
 * Utility functions for handling dynamic URLs in Firebase Auth actions
 */

/**
 * Get the current domain's continue URL for Firebase Auth actions
 * @param {string} path - The path to append to the current origin
 * @returns {string} The complete continue URL
 */
export const getDynamicContinueUrl = path => {
  const currentOrigin = window.location.origin
  return `${currentOrigin}${path.startsWith('/') ? path : `/${path}`}`
}

/**
 * Get action code settings for Firebase Auth with dynamic continue URL
 * @param {string} path - The path for the continue URL (e.g., '/reset-password')
 * @param {Object} additionalSettings - Additional action code settings
 * @returns {Object} Action code settings object
 */
export const getActionCodeSettings = (path, additionalSettings = {}) => {
  return {
    url: getDynamicContinueUrl(path),
    handleCodeInApp: true,
    ...additionalSettings,
  }
}

/**
 * Log the environment and URL information for debugging
 * @param {string} action - The action being performed (e.g., 'password-reset')
 * @param {string} continueUrl - The continue URL being used
 */
export const logAuthAction = (action, continueUrl) => {
  const isDev = import.meta.env.DEV
  const environment = isDev ? 'development' : 'production'

  console.log(`🔐 Firebase Auth ${action}:`)
  console.log(`   Environment: ${environment}`)
  console.log(`   Continue URL: ${continueUrl}`)
  console.log(`   Origin: ${window.location.origin}`)
}
