import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'
import { resolve } from 'path'
import { readFileSync } from 'fs'

// Read version from package.json
const packageJson = JSON.parse(readFileSync('./package.json', 'utf8'))
const APP_VERSION = packageJson.version

export default defineConfig(({ mode }) => {
  const env = process.env
  const isDev = mode === 'development'

  return {
    plugins: [
      vue(),
      vuetify({
        theme: {
          defaultTheme: 'light',
        },
      }),
      VitePWA({
        registerType: 'prompt',
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: false, // Wait for user confirmation
          cacheId: `preorder-v${APP_VERSION}`,
          // Enhanced runtime caching strategies
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: `google-fonts-stylesheets-v${APP_VERSION}`,
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: `google-fonts-webfonts-v${APP_VERSION}`,
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
                },
              },
            },
            {
              // Cache Firebase API calls with network-first strategy
              urlPattern: /^https:\/\/.*\.googleapis\.com\/.*$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: `api-cache-v${APP_VERSION}`,
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24, // 1 day
                },
                networkTimeoutSeconds: 10,
              },
            },
          ],
        },
        manifest: {
          name: 'PreOrder App',
          short_name: 'PreOrder',
          description: 'Real-time collaborative ordering platform',
          theme_color: '#1976D2',
          background_color: '#ffffff',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: 'favicon.ico',
              sizes: '64x64 32x32 24x24 16x16',
              type: 'image/x-icon',
            },
          ],
        },
        devOptions: {
          enabled: false, // Only enable PWA in production
        },
        injectRegister: false, // Keep false since we use custom registration
      }),
      // Bundle analyzer - only run when ANALYZE env var is set
      ...(env.ANALYZE
        ? [
            visualizer({
              filename: 'dist/stats.html',
              open: true,
              gzipSize: true,
              brotliSize: true,
            }),
          ]
        : []),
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
          // Simple, stable chunk splitting
          manualChunks: {
            vue: ['vue'],
            'vue-router': ['vue-router'],
            vuex: ['vuex'],
            vuetify: ['vuetify'],
            firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            vendor: ['axios', 'moment', 'vue-toastification'],
          },
        },
      },
      // Enhanced minification
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          pure_funcs: [
            'console.log',
            'console.info',
            'console.debug',
            'console.warn',
          ],
        },
        mangle: {
          safari10: true,
        },
        format: {
          comments: false,
        },
      },
      chunkSizeWarningLimit: 500,
      cssCodeSplit: true,
      assetsInlineLimit: 4096,
    },
  }
})
