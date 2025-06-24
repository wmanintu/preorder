# Workbox Cache Management Setup

This document explains how Workbox has been integrated into your Vue.js application for cache busting and progressive web app capabilities.

## 🚀 What's Been Added

### 1. Service Worker with Workbox

- **Automatic cache management** for static assets (JS, CSS, images)
- **Runtime caching** for external resources (Google Fonts, images)
- **Cache busting** with version-based updates
- **Offline support** for cached resources

### 2. Service Worker Update Component

- **Visual notifications** when app updates are available
- **Manual cache clearing** controls (dev mode)
- **Force update** functionality
- **User-friendly update prompts**

### 3. Cache Management Utility

- **Programmatic cache control** functions
- **Version checking** and update detection
- **Debug helpers** available in browser console
- **Critical resource preloading**

### 4. Version Management & Display

- **Automatic version bumping** scripts
- **Environment variable integration**
- **Build-time version injection**
- **Version display in footer** with update indicators
- **Detailed version information** dialog with system status

## 🔧 How It Works

### Cache Strategy

1. **Static Assets** (JS/CSS): StaleWhileRevalidate - serves from cache while updating in background
2. **Images**: CacheFirst - serves from cache for fast loading, caches for 30 days
3. **Fonts**: CacheFirst - caches Google Fonts for 1 year
4. **HTML**: Network-first approach with fallback to cache

### Cache Busting

- Version is stored in `VITE_APP_VERSION` environment variable
- Each build can increment version automatically
- Users get prompted to update when new version is detected
- Old caches are automatically cleaned up

## 🎯 Usage Instructions

### For Users

When a new version is available:

1. A notification will appear at the bottom of the screen
2. Click "Update" to refresh the app with new version
3. Click "Later" to dismiss (will show again on next visit)

### For Developers

#### Manual Cache Control

```javascript
// Clear all caches
window.cacheManager.clearAllCaches()

// Force complete app update
window.cacheManager.forceUpdate()

// Get cache information
window.cacheManager.getCacheInfo()

// Clear specific cache
window.cacheManager.clearCache('cache-name')
```

#### Enable Dev Controls UI

```javascript
// Show cache control buttons in UI
localStorage.setItem('showSWControls', 'true')
```

#### Version Management

```bash
# Bump patch version (1.0.0 -> 1.0.1)
npm run version:patch

# Bump minor version (1.0.0 -> 1.1.0)
npm run version:minor

# Bump major version (1.0.0 -> 2.0.0)
npm run version:major

# Build with version bump
npm run build:production

# Deploy with version bump
npm run deploy:production
```

## 📁 Files Added/Modified

### New Files

- `src/components/ServiceWorkerUpdate.vue` - Update notification component
- `src/components/VersionInfo.vue` - Detailed version information dialog
- `src/util/cacheManager.js` - Cache management utility
- `scripts/bump-version.js` - Version management script

### Modified Files

- `vite.config.js` - Added Workbox PWA plugin configuration
- `src/App.vue` - Added ServiceWorkerUpdate component
- `src/components/Footer.vue` - Added version display and update indicators
- `src/main.js` - Initialize cache manager
- `package.json` - Added version management scripts
- `.env` - Added VITE_APP_VERSION and VITE_BUILD_TIME variables

## ⚙️ Configuration

### Workbox Settings

```javascript
// vite.config.js
VitePWA({
  registerType: 'autoUpdate', // Auto-update service worker
  workbox: {
    cleanupOutdatedCaches: true, // Remove old caches
    clientsClaim: true, // Take control immediately
    skipWaiting: true, // Update service worker immediately
    globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'], // Files to cache
  },
})
```

### Runtime Caching

- **Google Fonts**: Cached for 1 year
- **Images**: Cached for 30 days, max 100 entries
- **Static Resources**: Stale-while-revalidate strategy
- **API Calls**: Can be added as needed

## 🔍 Debugging

### Check Service Worker Status

```javascript
// In browser console
navigator.serviceWorker.getRegistrations().then(console.log)
```

### View Cached Resources

1. Open Chrome DevTools
2. Go to Application tab
3. Click on "Cache Storage" in sidebar
4. View cached resources by cache name

### Monitor Cache Updates

```javascript
// Listen for cache update events
window.addEventListener('cacheUpdated', event => {
  console.log('Cache updated:', event.detail)
})
```

## 🚀 Production Deployment

### Automatic Version Bump

```bash
# This will bump version and build
npm run build:production

# This will bump version, build, and deploy
npm run deploy:production
```

### Manual Process

```bash
# 1. Bump version
npm run version:patch

# 2. Build
npm run build

# 3. Deploy
firebase deploy --only hosting
```

## 📱 PWA Features

The app now has basic PWA capabilities:

- **App manifest** for installation
- **Service worker** for offline functionality
- **Cache management** for performance
- **Update notifications** for new versions

To enhance PWA features further, consider adding:

- Custom app icons (replace the basic favicon reference)
- Push notifications
- Background sync
- Install prompts

## 🐛 Troubleshooting

### Cache Not Clearing

```javascript
// Force clear all caches
window.cacheManager.forceUpdate()
```

### Service Worker Not Updating

```javascript
// Unregister all service workers
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(registration => registration.unregister())
})
```

### Version Not Detected

1. Check `.env` file has correct `VITE_APP_VERSION`
2. Ensure version was bumped in `package.json`
3. Clear browser cache and reload

## 📝 Notes

- Service worker only works in production builds and HTTPS (or localhost)
- Cache clearing affects all stored data (localStorage, sessionStorage)
- Users will be prompted for updates automatically
- Dev controls are hidden in production unless manually enabled

For questions or issues, check the browser console for cache manager debug messages.
