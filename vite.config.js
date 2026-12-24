import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // Watching these stops the emulators from saving their data on Windows (it locks the folders).
  server: { watch: { ignored: ['**/emulator-data/**', '**/firebase-export-*/**'] } },
})
