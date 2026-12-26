import { expect, test as setup } from '@playwright/test'
import { ADMIN, VISITOR } from '../support/sessions.ts'
import { readTarget } from '../support/target.ts'

const { admin, bypassSecret } = readTarget()

setup.describe.configure({ mode: 'serial' })

setup('gets into the site under test', async ({ request }) => {
  // Vercel answers with a cookie that opens the preview. Sending the secret only here
  // keeps it away from any other site that a page may call.
  const headers = bypassSecret
    ? { 'x-vercel-protection-bypass': bypassSecret, 'x-vercel-set-bypass-cookie': 'true' }
    : undefined
  const response = await request.get('/api/health', { headers })

  expect(response.ok(), 'The site does not answer, or the bypass secret is wrong').toBe(true)
  expect(await response.json()).toMatchObject({ status: 'ok' })
  await request.storageState({ path: VISITOR })
})

setup('signs in the test user', async ({ browser }) => {
  const context = await browser.newContext({ storageState: VISITOR })
  const page = await context.newPage()

  await page.goto('/admin/login/')
  await page.locator('input[name="username"]').fill(admin.username)
  await page.locator('input[name="password"]').fill(admin.password)
  await page.locator('[type="submit"]').click()

  await expect(page.locator('#user-tools'), 'The test user cannot sign in').toBeVisible()
  await context.storageState({ path: ADMIN })
  await context.close()
})
