import type { ThemeKit } from '@/shared/themes'
import { buildQrOptions } from './build-qr-options'
import { drawQr } from './draw-qr'
import { type QrLayout, UNIT } from './layout'
import { measurePhrase, paintPhrase, paintSvg, readPixels, toPng } from './paint'
import type { PhraseLayout } from './phrase'
import { withPrintSize } from './png-print-size'
import { readQr } from './read-qr'
import { QrRuleError } from './rules'
import { loadThemeArt } from './theme-art'

/** Pixels per dot of the PNG. A whole number keeps the dots sharp. */
const PNG_SCALE = 24
/** The same dots when the QR is far from the camera. */
const FAR_SCALE = 3

export interface FinishedQr {
  png: Blob
  svg: Blob
  layout: QrLayout
  /** False when the full decoration could not be read and this is the plain version. */
  decorated: boolean
}

/** Draws the QR of a theme and reads it back. What it returns is what jsQR could read. */
export async function makeQr(kit: ThemeKit, url: string, phrase = ''): Promise<FinishedQr> {
  const art = await loadThemeArt(kit)

  for (const decorated of [true, false]) {
    const design = buildQrOptions(art, url, { decorated, withPhrase: phrase !== '' })
    const { layout } = design
    const svg = await drawQr(design)
    const canvas = await paintSvg(svg, layout, PNG_SCALE)
    const lettering = phrase ? await measurePhrase(phrase, art.theme, layout) : null
    if (lettering) paintPhrase(canvas, lettering, art.theme, layout)

    const readings = [1, FAR_SCALE / PNG_SCALE].map((scale) => readQr(readPixels(canvas, scale)))
    if (readings.some((link) => link !== url)) continue

    return {
      png: await withPrintSize(await toPng(canvas), canvas.width / layout.printMm.width),
      svg: new Blob([lettering ? await writePhrase(svg, lettering, kit) : svg], { type: 'image/svg+xml' }),
      layout,
      decorated,
    }
  }
  throw new QrRuleError('El QR no se pudo leer, ni siquiera con menos adorno. No lo imprimas.')
}

/** Adds the phrase to the SVG together with its font, so that the file does not depend on anything else. */
async function writePhrase(svg: string, { lines, x, fontSize }: PhraseLayout, kit: ThemeKit): Promise<string> {
  const { font, ink } = kit.theme
  const file = await (await fetch(kit.fontUrl)).blob()
  const drawing = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const create = (name: string, attributes: Record<string, string | number>, content: string) => {
    const element = drawing.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value))
    element.textContent = content
    return element
  }
  drawing.documentElement.append(
    create('style', {}, `@font-face{font-family:"${font}";src:url(${await toDataUrl(file)})}`),
    ...lines.map((line) =>
      create(
        'text',
        {
          x: x * UNIT,
          y: line.y * UNIT,
          fill: ink,
          'text-anchor': 'middle',
          'font-family': `"${font}", cursive`,
          'font-size': fontSize * UNIT,
        },
        line.text,
      ),
    ),
  )
  return new XMLSerializer().serializeToString(drawing)
}

function toDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
