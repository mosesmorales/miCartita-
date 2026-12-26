import { expect, test } from '@playwright/test'
import { LOG_MARKER } from '../../support/admin-api.ts'
import { readQrFromPng } from '../../support/qr.ts'
import { readTarget } from '../../support/target.ts'

test('says what miCartita is without scrolling', async ({ page }) => {
  await page.goto('/demo')

  for (const part of [
    page.getByRole('heading', { name: 'Una carta que se abre con un QR' }),
    page.getByRole('button', { name: 'Toca el sello para abrir la carta' }),
    page.getByRole('link', { name: 'Pruébala' }),
  ]) {
    await expect(part).toBeInViewport({ ratio: 1 })
  }
})

test('opens the sample letter and keeps the button in sight', async ({ page }) => {
  await page.goto('/demo')
  await page.getByRole('button', { name: 'Toca el sello para abrir la carta' }).click()

  // The letter takes the focus when it has finished opening.
  const letter = page.getByRole('article', { name: 'Carta' })
  await expect(letter).toBeFocused()
  await expect(letter).toContainText('Querida abuela Tere:')
  await expect(letter.getByRole('img', { name: /silla de madera/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Pruébala' })).toBeInViewport({ ratio: 1 })
})

test('lets anyone make a letter, and keeps nothing', async ({ page }) => {
  // Vercel adds its comments toolbar to every preview, and the toolbar makes calls of its own.
  await page.route(/^https:\/\/vercel\.live\//, (route) => route.abort())

  const calls: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/') || request.method() !== 'GET') {
      calls.push(`${request.method()} ${pathname}`)
    }
  })

  await page.goto('/demo')
  await page.getByRole('link', { name: 'Pruébala' }).click()
  await expect(page.getByText('Nada se guarda')).toBeInViewport({ ratio: 1 })

  const greeting = `Hola, ${LOG_MARKER}.`
  await page.getByRole('button', { name: 'Texto: Querida abuela Tere:' }).click()
  await page.getByRole('button', { name: 'Escribir' }).click()
  await page.getByRole('textbox', { name: 'Texto' }).fill(greeting)
  await expect(page.getByRole('button', { name: `Texto: ${greeting}` })).toBeVisible()
  await page.getByRole('button', { name: 'Listo' }).click()

  await page.getByRole('button', { name: 'Decorar' }).click()
  await page.getByRole('button', { name: 'Decórala por mí' }).click()
  await expect(page.getByRole('button', { name: /^Sticker: / })).not.toHaveCount(0)

  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await page.getByRole('button', { name: 'Publicar carta' }).click()
  await expect(page.getByText('Este QR es de muestra.')).toBeVisible()

  // A letter that was never saved has no page, so its QR has to open the demo.
  await expect(async () => {
    expect(readQrFromPng(await page.screenshot())).toBe(`${readTarget().publicOrigin}/demo`)
  }).toPass({ timeout: 10_000 })

  expect(calls).toEqual([])
  const kept = await page.evaluate(async () => ({
    values: JSON.stringify([localStorage, sessionStorage]),
    databases: await indexedDB.databases(),
  }))
  expect(kept.values).not.toContain(LOG_MARKER)
  expect(kept.databases).toEqual([])

  await page.goto('/demo/editor')
  await expect(page.getByRole('button', { name: 'Texto: Querida abuela Tere:' })).toBeVisible()
})
