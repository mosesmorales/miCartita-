import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { PNG } from 'pngjs'
import { readQrFromPng } from '../../support/qr.ts'
import { readTarget } from '../../support/target.ts'

const THEMES = new URL('../../../themes/', import.meta.url)

/** What each theme is called in the editor. A new theme gets its test without touching this file. */
const names = readdirSync(THEMES).map((id) => {
  const versions = readdirSync(new URL(`${id}/`, THEMES)).map((folder) => Number(folder.slice(1)))
  const file = new URL(`${id}/v${Math.max(...versions)}/theme.json`, THEMES)
  return (JSON.parse(readFileSync(file, 'utf-8')) as { name: string }).name
})

// The QR is the same file on every screen, so one of them is enough.
test.skip(({ isMobile }) => isMobile, 'The laptop already covers it')

// When jsQR cannot read a decorated QR, the site quietly draws a plain one. It depends on how the
// browser paints each edge, so the unit tests, which draw without a browser, can miss it.
for (const name of names) {
  test(`${name}: its QR keeps the decoration`, async ({ page }) => {
    await page.goto('/demo/editor')
    await page.getByRole('button', { name: 'Papel' }).click()
    await page.getByRole('group', { name: 'Tema' }).getByRole('button', { name }).click()
    await page.getByRole('button', { name: 'Publicar', exact: true }).click()
    await page.getByRole('button', { name: 'Publicar carta' }).click()

    const file = await downloadImage(page, `QR con el tema ${name}`)

    expect(readQrFromPng(file)).toBe(`${readTarget().publicOrigin}/demo`)
    expect(paintsOutsideThePaper(file)).toBe(true)
  })
}

/** The bytes of an image that only exists in the page, such as a drawing. */
async function downloadImage(page: Page, name: string): Promise<Buffer> {
  const bytes = await page.getByRole('img', { name }).evaluate(async (image: HTMLImageElement) => {
    const response = await fetch(image.src)
    return [...new Uint8Array(await response.arrayBuffer())]
  })
  return Buffer.from(bytes)
}

/** Only stickers and tape reach the outer edge. A plain QR leaves it empty. */
function paintsOutsideThePaper(file: Buffer): boolean {
  const { data, width, height } = PNG.sync.read(file)
  const edge = width * 0.03
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const isInside = Math.min(x, y, width - 1 - x, height - 1 - y) >= edge
      if (!isInside && data[(y * width + x) * 4 + 3]! > 0) return true
    }
  }
  return false
}
