// Development Troubleshooting Script
// Run this in the browser console if you have issues during development

console.log('🔍 Development Troubleshooting')
console.log('==============================')

// Check environment
console.log(`🌍 Environment: ${import.meta?.env?.DEV ? 'Development' : 'Production'}`)
console.log(`📦 Version: ${import.meta?.env?.VITE_APP_VERSION || 'Not set'}`)

// Check service worker status
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    console.log(`🔧 Service Workers: ${registrations.length} registered`)
    if (registrations.length > 0) {
      console.log('⚠️  Service workers found in development mode!')
      console.log('   Consider clearing them: Run in console: await navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(reg => reg.unregister()))')
    }
  })
} else {
  console.log('🔧 Service Worker: Not supported')
}

// Check cache status
if ('caches' in window) {
  caches.keys().then(cacheNames => {
    console.log(`💾 Cache Storage: ${cacheNames.length} caches`)
    if (cacheNames.length > 0) {
      console.log('   Cache names:', cacheNames)
      console.log('   To clear all caches: Run in console: caches.keys().then(names => Promise.all(names.map(name => caches.delete(name))))')
    }
  })
} else {
  console.log('💾 Cache Storage: Not supported')
}

// Check local storage
const storageKeys = Object.keys(localStorage)
console.log(`🗄️  Local Storage: ${storageKeys.length} keys`)
if (storageKeys.length > 0) {
  console.log('   Keys:', storageKeys)
}

console.log('')
console.log('🚀 Quick Fixes:')
console.log('   1. Clear all caches: caches.keys().then(names => Promise.all(names.map(name => caches.delete(name))))')
console.log('   2. Unregister SW: navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(reg => reg.unregister()))')
console.log('   3. Clear storage: localStorage.clear()')
console.log('   4. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)')
