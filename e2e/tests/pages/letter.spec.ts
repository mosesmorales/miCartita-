import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Locator, type Page, test } from '@playwright/test'
import { LOG_MARKER, PASSWORD } from '../../support/admin-api.ts'
import { readQrFromPng } from '../../support/qr.ts'
import { ADMIN, VISITOR } from '../../support/sessions.ts'
import { readTarget, toTestedUrl } from '../../support/target.ts'

const target = readTarget()

/** A photo of 2000 px that says, like the ones of a phone, where it was taken. */
const photo = fileURLToPath(new URL('../../fixtures/photo-with-location.jpg', import.meta.url))

const GREETING = `Querida Ana, ${LOG_MARKER}:`
const MESSAGE = 'Planté el limonero junto a la barda. <b>Ya tiene tres hojas</b> y mucha sombra.'
const SIGNATURE = 'Te abraza, Teo'
const NEW_SIGNATURE = 'Te abrazan, Teo y Lola'

test.use({ storageState: ADMIN })

test('a letter goes from a blank sheet to whoever scans its QR', async ({ page, browser }) => {
  test.slow() // It goes through every page of miCartita.
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const elements = page.getByRole('group', { name: 'Elementos de la carta' }).getByRole('button')

  await test.step('write it', async () => {
    await page.goto('/mis-cartas/nueva')
    await button('Papel').click()
    await button('Flores prensadas').click()
    await button('Listo').click()

    for (const [gap, text] of [
      ['¿Para quién es?', GREETING],
      ['Escribe tu carta aquí', MESSAGE],
      ['¿Quién la firma?', SIGNATURE],
    ] as const) {
      await button(`Texto vacío: ${gap}`).click()
      await page.getByRole('textbox', { name: 'Texto' }).fill(text)
      await button('Listo').click()
    }
  })

  await test.step('decorate it by hand and automatically', async () => {
    await button('Stickers').click()
    await button('Hoja').click()
    const chooser = page.waitForEvent('filechooser')
    await button('Foto').click()
    await (await chooser).setFiles(photo)
    await expect(elements).toHaveCount(5)

    const byHand = await placesOf(elements)
    await button('Decorar').click()
    await button('Decórala por mí').click()
    await expect(elements).not.toHaveCount(5)
    expect(await placesOf(elements)).toEqual(expect.arrayContaining(byHand))
    await button('Listo').click()
  })

  await test.step('find it again after reloading', async () => {
    await expect(page.getByRole('status')).toHaveText('Guardada en tu cuenta')
    const saved = await placesOf(elements)

    await page.reload()
    await expect(button(`Texto: ${GREETING}`)).toBeVisible()
    expect(await placesOf(elements)).toEqual(saved)
  })

  await test.step('publish it with a password', async () => {
    await button('Publicar').click()
    await expect(page.getByRole('dialog')).toContainText('No hace falta publicarla')
    await page.getByRole('checkbox', { name: /Pedir una clave/ }).check()
    await page.getByRole('textbox', { name: 'Clave' }).fill(PASSWORD)
    await button('Publicar carta').click()
    await page.getByRole('link', { name: 'Descargar e imprimir el QR' }).click()
  })

  const link = await test.step('download a QR that can be read', async () => {
    const png = readQrFromPng(await download(page, 'Descargar en PNG'))
    const svg = await readQrFromSvg(browser, await download(page, 'Descargar en SVG'))
    expect(png).toMatch(/\/c\/[\w-]{12}$/)
    expect(svg).toBe(png)
    return toTestedUrl(png!, target)
  })

  await test.step('open it on another phone', async () => {
    const context = await browser.newContext({ storageState: VISITOR, reducedMotion: 'reduce' })
    const visitor = await context.newPage()
    await visitor.goto(link)

    const password = visitor.getByLabel('Clave', { exact: true })
    await expect(password).toBeVisible()
    await expect(visitor.locator('body')).not.toContainText(LOG_MARKER)
    await password.fill('esta-no-es')
    await visitor.getByRole('button', { name: 'Abrir la carta' }).click()
    await expect(visitor.getByRole('alert')).toBeVisible()
    await expect(visitor.locator('body')).not.toContainText(LOG_MARKER)

    const pictureAnswer = visitor.waitForResponse(/\/api\/public\/letters\/[^/]+\/photos\//)
    await password.fill(PASSWORD)
    await visitor.getByRole('button', { name: 'Abrir la carta' }).click()

    const letter = visitor.getByRole('article', { name: 'Carta' })
    await expect(letter).toBeFocused()
    // The tags of the message are seen as they were written: nothing reads them as HTML.
    for (const text of [GREETING, MESSAGE, SIGNATURE]) await expect(letter).toContainText(text)

    const picture = await (await pictureAnswer).body()
    expect(/exif/i.test(picture.toString('latin1')), 'The photo says where it was taken').toBe(
      false,
    )
    await context.close()
  })

  await test.step('edit it again and publish it at the same link', async () => {
    const context = await browser.newContext({ storageState: VISITOR, reducedMotion: 'reduce' })
    const visitor = await context.newPage()

    await page.goto(page.url().replace(/qr$/, 'editar'))
    await button('Volver a editarla').click()
    await button('Editar la carta').click()
    await expect(button(`Texto: ${SIGNATURE}`)).toBeVisible()
    await visitor.goto(link)
    await expect(visitor.getByLabel('Clave', { exact: true })).toBeHidden()
    await expect(visitor.getByRole('heading', { level: 1 })).toContainText('No encontramos')

    await button(`Texto: ${SIGNATURE}`).click()
    await button('Escribir').click()
    await page.getByRole('textbox', { name: 'Texto' }).fill(NEW_SIGNATURE)
    await button('Listo').click()
    await button('Publicar').click()
    await expect(page.getByRole('dialog')).toContainText('Sigue con la clave que ya tenía')
    await button('Publicar carta').click()
    await expect(page.getByRole('link', { name: 'Descargar e imprimir el QR' })).toBeVisible()

    await visitor.reload()
    await visitor.getByLabel('Clave', { exact: true }).fill(PASSWORD)
    await visitor.getByRole('button', { name: 'Abrir la carta' }).click()
    await expect(visitor.getByRole('article', { name: 'Carta' })).toContainText(NEW_SIGNATURE)
    await context.close()
  })
})

/** What each element is and where it sits, to 1% of the sheet: saving rounds the rest. */
function placesOf(elements: Locator) {
  return elements.evaluateAll((all) =>
    all.map((element) => {
      const { left, top } = (element as HTMLElement).style
      return `${element.ariaLabel}: ${Math.round(parseFloat(left))}, ${Math.round(parseFloat(top))}`
    }),
  )
}

async function download(page: Page, name: string): Promise<Buffer> {
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name }).click()
  return readFile(await (await file).path())
}

/**
 * Reads the QR of an SVG as a browser draws it.
 *
 * jsQR misses some codes with round dots at one size and reads them at the next, so
 * a single failure says more about the reader than about the drawing.
 */
async function readQrFromSvg(browser: Browser, svg: Buffer): Promise<string | null> {
  const page = await browser.newPage()
  await page.setContent(`<img src="data:image/svg+xml;base64,${svg.toString('base64')}">`)
  let text: string | null = null
  for (const width of [400, 600, 800]) {
    await page.setViewportSize({ width: width + 40, height: width * 1.5 })
    await page.locator('img').evaluate((image: HTMLImageElement, size) => {
      image.width = size
      return image.decode()
    }, width)
    text = readQrFromPng(await page.screenshot())
    if (text) break
  }
  await page.close()
  return text
}
