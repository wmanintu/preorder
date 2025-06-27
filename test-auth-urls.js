/**
 * Test script to verify dynamic URL functionality
 * This script can be run in the browser console to test the auth URL utilities
 */

import {
  getDynamicContinueUrl,
  getActionCodeSettings,
  logAuthAction,
} from './src/utils/authUrls.js'

// Test the utility functions
console.log('🧪 Testing Dynamic Auth URL Utilities')
console.log('=====================================')

// Test 1: Basic continue URL generation
const resetUrl = getDynamicContinueUrl('/reset-password')
console.log('✅ Reset Password URL:', resetUrl)

// Test 2: Action code settings
const actionSettings = getActionCodeSettings('/reset-password')
console.log('✅ Action Code Settings:', actionSettings)

// Test 3: Current environment detection
const isDev = window.location.hostname === 'localhost'
console.log('✅ Environment:', isDev ? 'Development' : 'Production')
console.log('✅ Current Origin:', window.location.origin)

// Test 4: Different path scenarios
const testPaths = ['/reset-password', 'reset-password', '/forgot-password']
testPaths.forEach(path => {
  const url = getDynamicContinueUrl(path)
  console.log(`✅ Path "${path}" -> ${url}`)
})

console.log('=====================================')
console.log('🎉 All tests completed!')
