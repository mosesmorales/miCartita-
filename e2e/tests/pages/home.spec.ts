import { expect, test } from '@playwright/test'

test('the home page tells what miCartita is for, and lets you open a letter', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/')) calls.push(pathname)
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('main').getByRole('link', { name: 'Crear mi cuenta' }).first()).toBeInViewport({ ratio: 1 })

  for (const step of ['Escríbela', 'Decórala sin saber dibujar', 'Ciérrala', 'Entrégala']) {
    const title = page.getByRole('heading', { name: step })
    await title.scrollIntoViewIfNeeded()
    await expect(title).toBeVisible()
  }

  await page.getByRole('radio', { name: 'Papel kraft' }).check()
  await page.getByRole('button', { name: /abrir la carta/i }).click()
  await page.getByRole('button', { name: 'Cerrar el sobre' }).click()
  await expect(page.getByRole('button', { name: /abrir la carta/i })).toBeVisible()

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, 'The page moves sideways').toBeLessThanOrEqual(0)
  expect(calls, 'A visitor needs nothing from the API').toEqual([])
})
