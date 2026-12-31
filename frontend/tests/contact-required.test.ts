// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { resolveConfig } from 'vite'
import { afterEach, expect, it, vi } from 'vitest'

// Without who answers for the data, the privacy notice is worth nothing.
const root = fileURLToPath(new URL('..', import.meta.url))
const resolve = () => resolveConfig({ root, logLevel: 'silent' }, 'build')

afterEach(() => vi.unstubAllEnvs())

it('does not build production without a contact for the privacy notice', async () => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('VITE_CONTACT_NAME', 'Ana Inventada')
  vi.stubEnv('VITE_CONTACT_ADDRESS', 'Calle Falsa 123')
  await expect(resolve()).rejects.toThrow('VITE_CONTACT_EMAIL')

  vi.stubEnv('VITE_CONTACT_EMAIL', 'hola@example.com')
  await expect(resolve()).resolves.toBeDefined()
})

it('builds a preview without it', async () => {
  vi.stubEnv('VERCEL_ENV', 'preview')

  await expect(resolve()).resolves.toBeDefined()
})
