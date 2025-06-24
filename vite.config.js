import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'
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
          enabled: true,
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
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
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['vue', 'vue-router', 'vuex'],
            vuetify: ['vuetify'],
            firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          },
          // Add version to asset filenames for cache busting
          assetFileNames: assetInfo => {
            const info = assetInfo.name.split('.')
            const ext = info[info.length - 1]
            if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
              return `assets/img/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash][extname]`
            }
            return `assets/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash][extname]`
          },
          chunkFileNames: `assets/js/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash].js`,
          entryFileNames: `assets/js/[name]-v${env.VITE_APP_VERSION || '1.0.0'}.[hash].js`,
        },
      },
    },
  }
})
