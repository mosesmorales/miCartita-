import type { Theme } from '@/shared/contracts'
import type { QrLayout } from './layout'
import { layoutPhrase, type PhraseLayout } from './phrase'

/** Draws the SVG on a canvas, with `scale` pixels per module of the QR. */
export async function paintSvg(svg: string, { view }: QrLayout, scale: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = view.width * scale
  canvas.height = view.height * scale

  // An SVG measured in mm would be drawn small and then stretched.
  const sized = svg
    .replace(/ width="[^"]+"/, ` width="${canvas.width}"`)
    .replace(/ height="[^"]+"/, ` height="${canvas.height}"`)
  const address = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = address
    await image.decode()
    context(canvas).drawImage(image, 0, 0, canvas.width, canvas.height)
  } finally {
    URL.revokeObjectURL(address)
  }
  return canvas
}

/** Decides the size of the phrase with the real lettering of the theme. */
export async function measurePhrase(phrase: string, { font }: Theme, layout: QrLayout): Promise<PhraseLayout> {
  const size = 100
  await document.fonts.load(`${size}px "${font}"`, phrase)
  const ruler = context(document.createElement('canvas'))
  ruler.font = `${size}px "${font}", cursive`
  return layoutPhrase(phrase, layout, (text) => ruler.measureText(text).width / size)
}

/**
 * Writes the phrase straight on the canvas. Safari can paint an SVG before the font inside it
 * is ready, and then the phrase comes out in another lettering.
 */
export function paintPhrase(
  canvas: HTMLCanvasElement,
  { lines, x, fontSize }: PhraseLayout,
  { font, ink }: Theme,
  { view }: QrLayout,
): void {
  const pen = context(canvas)
  const scale = canvas.width / view.width
  pen.font = `${fontSize * scale}px "${font}", cursive`
  pen.fillStyle = ink
  pen.textAlign = 'center'
  for (const line of lines) pen.fillText(line.text, (x - view.x) * scale, (line.y - view.y) * scale)
}

/** The pixels as a reader sees them: on white paper, and smaller if `scale` is less than 1. */
export function readPixels(source: HTMLCanvasElement, scale = 1): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  const pen = context(canvas)
  pen.fillStyle = '#FFFFFF'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(source, 0, 0, canvas.width, canvas.height)
  return pen.getImageData(0, 0, canvas.width, canvas.height)
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The canvas is empty'))), 'image/png')
  })
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('This browser cannot draw on a canvas')
  return pen
}
