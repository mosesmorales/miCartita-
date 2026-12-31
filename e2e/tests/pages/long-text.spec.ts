import { expect, test } from '@playwright/test'
import { LOG_MARKER } from '../../support/admin-api.ts'
import { ADMIN } from '../../support/sessions.ts'

const SHORT = `Planté un limonero, ${LOG_MARKER}.`
/** Taller than the longest sheet, which is measured in its own width: it is on every screen. */
const LONG = `${SHORT} `.repeat(90).trim()

test.use({ storageState: ADMIN })

test('a text longer than the sheet says so, and shortening it puts everything back', async ({ page }) => {
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true })
  const words = page.getByRole('textbox', { name: 'Texto' })
  const body = button(/^Texto: Planté un limonero/)
  const signature = button('Texto: Te abraza, Teo')
  const gap = async () => (await signature.boundingBox())!.y - (await body.boundingBox())!.y

  await page.goto('/mis-cartas/nueva')
  await button('Texto vacío: ¿Quién la firma?').click()
  await words.fill('Te abraza, Teo')
  await button('Listo').click()
  await button('Texto vacío: Escribe tu carta aquí').click()
  await words.fill(SHORT)
  const before = await gap()

  await words.fill(LONG)
  await expect(page.getByRole('alert')).toContainText('parte del texto queda fuera')
  await expect(page.getByRole('status')).toHaveText('Guardada en tu cuenta')

  await words.fill(SHORT)
  await expect(page.getByRole('alert')).toBeHidden()
  await expect.poll(gap).toBeCloseTo(before, 0)
  await expect(page.getByRole('status')).toHaveText('Guardada en tu cuenta')
})
