import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildQrOptions, type QrDesign } from './build-qr-options'
import { drawQr } from './draw-qr'
import { UNIT } from './layout'
import { readQr } from './read-qr'
import { contrast, MIN_CONTRAST } from './rules'
import { LINK, rasterize, stubImages, themeArts } from './testing'

beforeEach(stubImages)
afterEach(() => void vi.unstubAllGlobals())

const themes = themeArts.map((art) => [art.theme.id, art] as const)

describe.each(themes)('%s', (_, art) => {
  it.each([
    ['QR', {}],
    ['card', { withPhrase: true }],
    ['plain version', { decorated: false }],
  ])('its %s can be read at 200, 400 and 1200 px', async (_, options) => {
    const svg = await drawQr(buildQrOptions(art, LINK, options))

    for (const width of [200, 400, 1200]) {
      expect(readQr(rasterize(svg, width)), `${width} px`).toBe(LINK)
    }
  })

  it('can be read with links of other lengths', async () => {
    for (const path of ['/demo', '/c/zZ9_-0aB1xQw', '/c/una-direccion-mucho-mas-larga']) {
      const link = `https://micartita.vercel.app${path}`
      const svg = await drawQr(buildQrOptions(art, link))

      expect(readQr(rasterize(svg, 400)), link).toBe(link)
    }
  })

  it('keeps stickers and tape out of the clean margin', async () => {
    const design = buildQrOptions(art, LINK, { withPhrase: true })
    const drawing = new DOMParser().parseFromString(await drawQr(design), 'image/svg+xml')
    const decoration = drawing.querySelectorAll('svg > g > use, svg > g > [fill="url(#tape)"]')
    drawing.querySelectorAll('svg > :not(defs)').forEach((layer) => layer.remove())
    const group = drawing.createElementNS('http://www.w3.org/2000/svg', 'g')
    group.setAttribute('transform', `scale(${UNIT})`)
    group.append(...decoration)
    drawing.documentElement.append(group)

    const pixels = pixelsOf(design, new XMLSerializer().serializeToString(drawing), 'transparent')

    expect(decoration.length).toBeGreaterThan(0)
    expect(pixels.outside.some(([, alpha]) => alpha > 0)).toBe(true)
    expect(pixels.clean.every(([, alpha]) => alpha === 0)).toBe(true)
  })

  it('keeps its clean margin light, texture included', async () => {
    const design = buildQrOptions(art, LINK)
    const ink = design.options.dotsOptions!.color!

    const { margin } = pixelsOf(design, await drawQr(design), 'white')

    expect(Math.min(...margin.map(([color]) => contrast(ink, color)))).toBeGreaterThan(MIN_CONTRAST)
  })
})

it('leaves nothing that depends on other files or that some programs cannot open', async () => {
  for (const art of themeArts) {
    const svg = await drawQr(buildQrOptions(art, LINK))

    expect(svg).not.toMatch(/<image|<foreignObject|(href|src)="(?!#)/)
    expect(svg).not.toContain("url('")
  }
})

type Pixel = [color: string, alpha: number]

/** Sorts the pixels by the part of the drawing where they fall, at 8 pixels per dot. */
function pixelsOf({ layout }: QrDesign, svg: string, background: 'white' | 'transparent') {
  const scale = 8
  const { data, width } = rasterize(svg, layout.view.width * scale, background)
  const parts: Record<'clean' | 'margin' | 'outside', Pixel[]> = { clean: [], margin: [], outside: [] }
  for (let i = 0; i < data.length; i += 4) {
    const x = ((i / 4) % width) / scale + layout.view.x
    const y = Math.floor(i / 4 / width) / scale + layout.view.y
    const color = [data[i]!, data[i + 1]!, data[i + 2]!].map((c) => c.toString(16).padStart(2, '0'))
    const pixel: Pixel = [`#${color.join('')}`, data[i + 3]!]

    const depth = Math.min(x, y, layout.clean - x - 1 / scale, layout.clean - y - 1 / scale)
    if (depth < 0) parts.outside.push(pixel)
    else parts.clean.push(pixel)
    // The outermost pixels of the dots blend with the paper.
    if (depth >= 0 && depth < 4 - 1 / scale) parts.margin.push(pixel)
  }
  return parts
}
