/**
 * Writes in a PNG how large it is on paper, so that programs print it at that size.
 * It is the pHYs chunk of the PNG format, which goes right after the header.
 */
export async function withPrintSize(png: Blob, pixelsPerMm: number): Promise<Blob> {
  const HEADER_END = 33
  const chunk = new DataView(new ArrayBuffer(21))
  chunk.setUint32(0, 9) // length of the data
  'pHYs'.split('').forEach((letter, i) => chunk.setUint8(4 + i, letter.charCodeAt(0)))
  chunk.setUint32(8, Math.round(pixelsPerMm * 1000))
  chunk.setUint32(12, Math.round(pixelsPerMm * 1000))
  chunk.setUint8(16, 1) // the unit is the meter
  chunk.setUint32(17, crc32(new Uint8Array(chunk.buffer, 4, 13)))
  return new Blob([png.slice(0, HEADER_END), chunk.buffer, png.slice(HEADER_END)], { type: 'image/png' })
}

function crc32(bytes: Uint8Array): number {
  let crc = ~0
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return ~crc >>> 0
}
