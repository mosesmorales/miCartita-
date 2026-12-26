import { createRequire } from 'node:module'
import type { QRCode } from 'jsqr'
import { PNG } from 'pngjs'

// jsQR ships as a UMD bundle, so its default export needs require() under Node ESM.
const jsQR = createRequire(import.meta.url)('jsqr') as (
  data: Uint8ClampedArray,
  width: number,
  height: number,
) => QRCode | null

/**
 * Reads the text of a QR in a PNG file. Returns null when no QR can be read.
 *
 * Transparent pixels are flattened on white, which is how a printer or a chat
 * shows them. Reading them as they are would turn them black.
 */
export function readQrFromPng(file: Buffer): string | null {
  const { data, width, height } = PNG.sync.read(file)
  const flattened = new Uint8ClampedArray(data.length)

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]! / 255
    for (let channel = 0; channel < 3; channel += 1) {
      flattened[i + channel] = data[i + channel]! * alpha + 255 * (1 - alpha)
    }
    flattened[i + 3] = 255
  }

  return jsQR(flattened, width, height)?.data ?? null
}
