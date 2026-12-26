import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

const django = 'http://127.0.0.1:8000'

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
