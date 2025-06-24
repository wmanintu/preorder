import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      vue(),
      vuetify({
        autoImport: true,
      }),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: {
          enabled: false, // Disable service worker in development
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          // Exclude development files and source maps
          globIgnores: ['**/src/**', '**/*.map', '**/node_modules/**'],
          // Force cache busting for all assets by including version in cache name
          cacheId: `preorder-v${env.VITE_APP_VERSION || '1.0.0'}`,
          // Runtime caching with aggressive version-based invalidation
          runtimeCaching: [
            {
              // Cache all external resources (fonts, CDN assets, etc.)
              urlPattern: /^https:\/\/.*/,
              handler: 'CacheFirst',
              options: {
                cacheName: `external-resources-v${env.VITE_APP_VERSION || '1.0.0'}`,
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
                },
              },
            },
            {
              // Cache all static assets with version-based cache names
              urlPattern: /\.(png|jpg|jpeg|svg|gif|js|css|woff|woff2|ttf|eot)$/,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: `static-assets-v${env.VITE_APP_VERSION || '1.0.0'}`,
                plugins: [
                  {
                    cacheKeyWillBeUsed: async ({ request }) => {
                      // Add version and build time to cache key to force invalidation
                      const url = new URL(request.url)
                      url.searchParams.set('v', env.VITE_APP_VERSION || '1.0.0')
                      url.searchParams.set(
                        't',
                        env.VITE_BUILD_TIME || Date.now()
                      )
                      return url.toString()
                    },
                  },
                ],
              },
            },
          ],
        },
        manifest: {
          name: 'Preorder App',
          short_name: 'Preorder',
          description: 'Preorder management application',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          display: 'standalone',
          icons: [
            {
              src: 'favicon.ico',
              sizes: '64x64 32x32 24x24 16x16',
              type: 'image/x-icon',
            },
          ],
        },
      }),
      // Bundle analyzer - only run when ANALYZE env var is set
      ...(env.ANALYZE ? [visualizer({
        filename: 'dist/stats.html',
        open: true,
        gzipSize: true,
        brotliSize: true,
      })] : []),
    ],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 8080,
      host: true,
      open: true,
    },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2015',
    
    // Optimize bundle splitting for better caching and smaller initial load
    rollupOptions: {
      output: {
        // Enhanced manual chunks for better separation and smaller bundles
        manualChunks: (id) => {
          // Create more granular chunks based on actual dependencies
          if (id.includes('node_modules')) {
            // Vue ecosystem - keep separate for better caching
            if (id.includes('@vue/runtime-core') || id.includes('@vue/reactivity')) {
              return 'vue-runtime'
            }
            if (id.includes('@vue/runtime-dom')) {
              return 'vue-dom'
            }
            if (id.includes('vue') && !id.includes('vue-router') && !id.includes('vuex')) {
              return 'vue-core'
            }
            if (id.includes('vue-router')) {
              return 'vue-router'
            }
            if (id.includes('vuex')) {
              return 'vuex'
            }
            
            // Vuetify - split into much smaller chunks for better loading
            if (id.includes('vuetify')) {
              if (id.includes('components/VBtn') || id.includes('components/VCard') || id.includes('components/VList')) {
                return 'vuetify-basic'
              }
              if (id.includes('components/VForm') || id.includes('components/VTextField') || id.includes('components/VSelect')) {
                return 'vuetify-forms'
              }
              if (id.includes('components/VTabs') || id.includes('components/VDialog') || id.includes('components/VMenu')) {
                return 'vuetify-navigation'
              }
              if (id.includes('components/VDataTable') || id.includes('components/VPagination')) {
                return 'vuetify-data'
              }
              if (id.includes('components/VApp') || id.includes('components/VMain') || id.includes('layout')) {
                return 'vuetify-layout'
              }
              if (id.includes('composables')) {
                return 'vuetify-composables'
              }
              return 'vuetify-core'
            }
            
            // Firebase - split by feature for better loading
            if (id.includes('firebase')) {
              if (id.includes('auth')) {
                return 'firebase-auth'
              }
              if (id.includes('firestore')) {
                return 'firebase-firestore'
              }
              if (id.includes('app')) {
                return 'firebase-app'
              }
              return 'firebase-core'
            }
            
            // Large utility libraries
            if (id.includes('moment')) {
              return 'moment'
            }
            if (id.includes('axios')) {
              return 'axios'
            }
            if (id.includes('vue-toastification')) {
              return 'vue-toastification'
            }
            if (id.includes('@mdi/font')) {
              return 'mdi-icons'
            }
            
            // Group smaller node_modules together
            return 'vendor'
          }
          
          // Your app code chunks
          if (id.includes('src/views')) {
            return 'views'
          }
          if (id.includes('src/components')) {
            return 'components'
          }
          if (id.includes('src/store')) {
            return 'store'
          }
          if (id.includes('src/api')) {
            return 'api'
          }
        },
        
        // Optimize chunk and asset naming
        chunkFileNames: (chunkInfo) => {
          // Create smaller, more targeted chunks
          const name = chunkInfo.name
          if (chunkInfo.isEntry) {
            return `assets/js/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash].js`
          }
          return `assets/js/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash].js`
        },
        
        entryFileNames: `assets/js/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash].js`,
        
        // Optimize asset file naming
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name
          const extType = name.split('.').pop()
          
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(extType)) {
            return `assets/img/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash][extname]`
          }
          if (/woff2?|eot|ttf|otf/i.test(extType)) {
            return `assets/fonts/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash][extname]`
          }
          return `assets/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash][extname]`
        },
      },
    },
    
    // Enhanced minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
        passes: 2, // Multiple passes for better compression
      },
      mangle: {
        safari10: true,
      },
      format: {
        comments: false, // Remove comments
      },
    },
    
    // Reduce chunk size warning limit
    chunkSizeWarningLimit: 300, // 300KB warning instead of 500KB
    
    // Additional optimizations
    cssCodeSplit: true, // Split CSS into separate files
    assetsInlineLimit: 4096, // Inline assets smaller than 4KB
  },
  }
})
