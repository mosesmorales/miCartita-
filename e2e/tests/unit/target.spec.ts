import { expect, test } from '@playwright/test'
import { readTarget, toTestedUrl } from '../../support/target.ts'

const PRODUCTION = 'https://micartita.vercel.app'
const PREVIEW = 'https://micartita-git-example.vercel.app'
const env = {
  E2E_BASE_URL: PREVIEW,
  E2E_ADMIN_USERNAME: 'usuario-de-prueba',
  E2E_ADMIN_PASSWORD: 'inventada',
  VERCEL_AUTOMATION_BYPASS_SECRET: 'inventado',
}

test('names every variable that is missing', () => {
  expect(() => readTarget({})).toThrow(
    'E2E_BASE_URL, E2E_ADMIN_USERNAME, E2E_ADMIN_PASSWORD, VERCEL_AUTOMATION_BYPASS_SECRET',
  )
  expect(() => readTarget({ ...env, VERCEL_AUTOMATION_BYPASS_SECRET: '' })).toThrow(
    'Missing environment variables: VERCEL_AUTOMATION_BYPASS_SECRET.',
  )
  expect(() => readTarget({ ...env, E2E_BASE_URL: 'preview' })).toThrow('not a valid URL')
})

test('does not ask for the bypass secret on a local server', () => {
  const local = {
    ...env,
    E2E_BASE_URL: 'http://localhost:5173',
    VERCEL_AUTOMATION_BYPASS_SECRET: '',
  }
  expect(readTarget(local).bypassSecret).toBeNull()
})

test('refuses to run against production', () => {
  for (const production of [
    { E2E_BASE_URL: `${PRODUCTION}/demo` },
    { E2E_BASE_URL: PRODUCTION, VITE_PUBLIC_BASE_URL: 'http://localhost:5173' },
    { E2E_BASE_URL: 'https://cartas.example', VITE_PUBLIC_BASE_URL: 'https://cartas.example' },
  ]) {
    expect(() => readTarget({ ...env, ...production })).toThrow('cannot run against production')
  }
})

test('opens a printed link on the address under test', () => {
  const url = toTestedUrl(`${PRODUCTION}/c/AbCdEfGhIjKl`, readTarget(env))
  expect(url).toBe(`${PREVIEW}/c/AbCdEfGhIjKl`)
})

test('rejects a QR that points to a preview', () => {
  expect(() => toTestedUrl(`${PREVIEW}/c/AbCdEfGhIjKl`, readTarget(env))).toThrow(
    'The QR points to',
  )
})
