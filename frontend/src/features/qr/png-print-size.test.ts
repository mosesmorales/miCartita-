import { expect, it } from 'vitest'
import { withPrintSize } from './png-print-size'
import { rasterize } from './testing'

it('tells the printer how large the image is, and leaves the rest as it was', async () => {
  const { png } = rasterize('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>', 8)

  const sized = await withPrintSize(new Blob([new Uint8Array(png)]), 25)

  const bytes = new Uint8Array(await sized.arrayBuffer())
  // Length 9, "pHYs", 25,000 pixels per meter twice, meters, and the checksum that zlib gives for them.
  expect(Array.from(bytes.slice(33, 50))).toEqual([
    0, 0, 0, 9, 0x70, 0x48, 0x59, 0x73, 0, 0, 0x61, 0xa8, 0, 0, 0x61, 0xa8, 1,
  ])
  expect(Array.from(bytes.slice(50, 54))).toEqual([0x1d, 0x20, 0x55, 0x80])
  expect(Array.from(bytes.slice(54))).toEqual(Array.from(png.subarray(33)))
})
