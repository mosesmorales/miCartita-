import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Django has to see the address of the browser: it rejects a form or an API write that
// seems to come from another site. Vite changes it unless we ask it not to.
const django = { target: 'http://127.0.0.1:8000', changeOrigin: false }

/**
 * The privacy notice has to say who answers for the data. Without that, production does not build,
 * and Vercel leaves the previous version online. A preview only warns.
 */
function requireContact(): Plugin {
  return {
    name: 'require-contact',
    apply: 'build',
    configResolved({ env, logger }) {
      const needed = ['VITE_CONTACT_NAME', 'VITE_CONTACT_ADDRESS', 'VITE_CONTACT_EMAIL']
      const missing = needed.filter((variable) => !env[variable])
      if (missing.length === 0 || !process.env.VERCEL_ENV) return
      const message = `The privacy notice needs these variables in Vercel: ${missing.join(', ')}`
      if (process.env.VERCEL_ENV === 'production') throw new Error(message)
      logger.warn(message)
    },
  }
}

export default defineConfig({
  plugins: [vue(), requireContact()],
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
