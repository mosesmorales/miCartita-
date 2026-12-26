import jsQR from 'jsqr'

/** What a phone would read, or null. It only looks for dark on light, which every reader understands. */
export function readQr({ data, width, height }: Pick<ImageData, 'data' | 'width' | 'height'>): string | null {
  return jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data ?? null
}
