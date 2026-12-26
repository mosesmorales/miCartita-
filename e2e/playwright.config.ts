import { defineConfig, devices } from '@playwright/test'
import { VISITOR } from './support/sessions.ts'
import { readTarget } from './support/target.ts'

const isCi = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests',
  testIgnore: 'unit/**',
  forbidOnly: isCi,
  reporter: isCi ? [['github'], ['list']] : 'list',
  use: {
    baseURL: readTarget().testedOrigin,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  projects: [
    {
      name: 'session',
      testMatch: 'session.setup.ts',
    },
    {
      name: 'phone',
      dependencies: ['session'],
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, storageState: VISITOR },
    },
    {
      name: 'laptop',
      dependencies: ['session'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        storageState: VISITOR,
      },
    },
  ],
})
