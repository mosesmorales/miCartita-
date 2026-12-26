import { defineConfig } from '@playwright/test'

/** Checks the helpers themselves. It needs no browser, no server and no variables. */
export default defineConfig({
  testDir: './tests/unit',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
})
