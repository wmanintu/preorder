# Cache Management Documentation

This document explains the cache management setup for the Preorder Vue.js application.

## Overview

The application now uses Vite PWA plugin for controlled cache management in production, replacing the previous manual Workbox setup.

## PWA Cache Management

### Configuration

The PWA is configured in `vite.config.js` with the following features:

- **Auto-update**: Service worker automatically updates when new versions are available
- **Automatic cleanup**: Old caches are automatically cleaned up
- **Selective caching**: Only essential files are cached (JS, CSS, HTML, images, fonts)
- **Production-only**: PWA features are disabled in development
- **Simplified approach**: No user interaction required for updates

### Update Flow

1. When a new version is deployed, the service worker detects changes
2. The service worker automatically downloads and caches the new version
3. The new version becomes active automatically on the next page load
4. Users get the latest version seamlessly without manual intervention

### Implementation Details

The PWA functionality uses the `autoUpdate` strategy which:

- Automatically registers the service worker
- Downloads updates in the background
- Activates new versions without user prompts
- Provides seamless cache management without UI complexity

## Cache Clearing Methods

### For Developers

#### 1. Build with Version Bump

```bash
npm run build:production  # Automatically bumps patch version and builds
npm run deploy           # Builds with version bump and deploys
```

#### 2. Manual Version Bumping

```bash
npm run version:patch    # 0.1.6 → 0.1.7
npm run version:minor    # 0.1.6 → 0.2.0
npm run version:major    # 0.1.6 → 1.0.0
```

#### 3. Development Tools

- Open Chrome DevTools → Application → Storage → Clear storage
- Use "Empty Cache and Hard Reload" (DevTools must be open)

### For Users

#### 1. Automatic Updates (Default)

- Updates happen automatically in the background
- No user action required
- New versions become available on next page load or refresh

#### 2. Browser Cache Clearing (Manual)

- **Chrome/Edge**: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- **Firefox**: Ctrl+F5 (Windows) or Cmd+Shift+R (Mac)
- **Safari**: Cmd+Option+R (Mac)

#### 3. Manual Browser Cache Clear

- Chrome: Settings → Privacy and security → Clear browsing data
- Firefox: Settings → Privacy & Security → Clear Data
- Safari: Develop → Empty Caches (if Develop menu is enabled)

#### 4. Console Utilities

For advanced users or debugging, paste this in the browser console:

```javascript
// Load cache utilities
var script = document.createElement('script')
script.src = '/cache-utils.js'
document.head.appendChild(script)

// Then use any of these functions:
clearAppCache() // Clear all cache
clearFirebaseCache() // Clear Firebase cache only
clearPWACache() // Clear PWA cache only
hardReload() // Force reload with cache bypass
showCacheInfo() // Show current cache status
```

## Technical Details

### Service Worker Strategy

- **Registration**: `prompt` - Users are prompted for updates
- **Skip Waiting**: `false` - New service worker waits for user approval
- **Cleanup**: `true` - Old caches are automatically removed

### Cached Resources

The following file types are cached:

- JavaScript files (`.js`)
- CSS files (`.css`)
- HTML files (`.html`)
- Images (`.ico`, `.png`, `.svg`)
- Fonts (`.woff2`)

### Cache Invalidation

Cache is invalidated when:

1. File content changes (detected by hash)
2. Service worker version changes
3. User manually clears cache
4. User accepts PWA update prompt

## Best Practices

### For Developers

1. **Use version bumping**: Always bump version before production deployments
2. **Test locally**: Use `npm run preview` to test PWA functionality locally
3. **Monitor updates**: Check browser DevTools → Application → Service Workers

### For Deployment

1. **Production builds**: Use `npm run build:production` for version management
2. **Staged deployment**: Test updates on preview channel first
3. **Monitor rollout**: Ensure users receive update notifications

### For Users

1. **Accept updates**: When prompted, accept updates for the latest features
2. **Report issues**: If experiencing caching issues, try hard refresh first
3. **Clear cache**: Use browser's hard refresh (Ctrl+Shift+R) for immediate cache bypass

## Troubleshooting

### Common Issues

#### PWA Update Not Showing

- Check if running in production build (`npm run build` + `npm run preview`)
- Verify service worker is registered (DevTools → Application → Service Workers)
- Ensure files have actually changed between versions

#### Cache Not Clearing

- Try hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
- Use browser's "Empty Cache and Hard Reload" option
- Clear browser data manually through settings

#### Firebase Auth Issues After Cache Clear

- Firebase authentication tokens are cached, clearing cache requires re-login
- This is expected behavior for security
- Use `clearFirebaseCache()` to clear only Firebase-related cache

### Development Debugging

```bash
# Analyze bundle and caching
npm run build:analyze

# Test PWA functionality
npm run build
npm run preview

# Check service worker registration
# Open DevTools → Application → Service Workers
```

## Migration Notes

This setup replaces the previous manual Workbox configuration with:

- Cleaner, more maintainable configuration
- Automatic cache cleanup
- Better user experience with update prompts
- Integrated version management

The old cache versioning system has been completely removed in favor of Vite's built-in hash-based cache invalidation.
