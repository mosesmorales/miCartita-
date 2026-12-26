import { defineConfig } from '@playwright/test'

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  projects: [
    {
      // Checks the helpers themselves. It needs no browser and no server.
      name: 'support',
      testDir: './tests/unit',
    },
  ],
})
