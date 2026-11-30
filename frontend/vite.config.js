import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Dev only: forward /api requests from the Vite dev server (port 5173)
  // to the local Express backend (port 3000), so the frontend can use
  // relative URLs like fetch('/api/health') in dev and in production.
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
