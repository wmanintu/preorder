import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Watching these stops the emulators from saving their data on Windows (it locks the folders).
  server: { watch: { ignored: ['**/emulator-data/**', '**/firebase-export-*/**'] } },
})
