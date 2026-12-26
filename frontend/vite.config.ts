import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Django has to see the address of the browser: it rejects a form or an API write that
// seems to come from another site. Vite changes it unless we ask it not to.
const django = { target: 'http://127.0.0.1:8000', changeOrigin: false }

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Same paths as in vercel.json, so that the browser sees a single site here too.
    proxy: { '/api': django, '/admin': django, '/static': django },
    // contracts/ and themes/ live next to this folder.
    fs: { allow: ['..'] },
  },
  test: {
    environment: 'jsdom',
  },
})
