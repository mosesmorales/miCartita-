import { expect, test as setup } from '@playwright/test'
import { writableField } from '../support/fields.ts'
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

  await page.goto('/entrar')
  await writableField(page, 'Correo').fill(admin.username)
  await writableField(page, 'Contraseña').fill(admin.password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page, 'The test user cannot sign in').toHaveURL('/mis-cartas')
  await context.storageState({ path: ADMIN })
  await context.close()
})
