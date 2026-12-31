import { defineConfig, devices } from '@playwright/test'
import { VISITOR } from './support/sessions.ts'
import { readTarget } from './support/target.ts'

const isCi = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCi,
  reporter: isCi ? [['github'], ['list']] : 'list',
  use: {
    baseURL: readTarget().testedOrigin,
    // A button that is missing should fail soon, and say which one.
    actionTimeout: 8_000,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    // Some failures never happen again. CI keeps what the page did, to look for the cause later.
    trace: isCi ? 'retain-on-failure' : 'off',
  },
  projects: [
    {
      name: 'session',
      testMatch: 'session.setup.ts',
    },
    {
      name: 'api',
      testDir: './tests/api',
      dependencies: ['session'],
      use: { storageState: VISITOR },
    },
    {
      name: 'phone',
      testDir: './tests/pages',
      dependencies: ['session'],
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, storageState: VISITOR },
    },
    {
      name: 'laptop',
      testDir: './tests/pages',
      dependencies: ['session'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        storageState: VISITOR,
      },
    },
  ],
})
