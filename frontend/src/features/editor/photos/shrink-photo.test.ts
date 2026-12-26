import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fitInside, MAX_BYTES, shrinkPhoto, UnreadablePhotoError } from './shrink-photo'

/** Answers like the canvas of a browser that writes these types, with a photo of this size. */
function browserThatWrites(types: string[], sizeAt: (quality: number) => number = () => 1000) {
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
    fillRect: vi.fn(),
  } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback, type = 'image/png', quality = 1) => {
      const blob = new Blob([], { type: types.includes(type) ? type : 'image/png' })
      Object.defineProperty(blob, 'size', { value: sizeAt(quality) })
      callback(blob)
    },
  )
  return drawImage
}

describe('shrinking a photo', () => {
  const decode = vi.fn<() => Promise<void>>()

  beforeEach(() => {
    decode.mockResolvedValue()
    vi.stubGlobal('Image', class {
      naturalWidth = 4000
      naturalHeight = 3000
      decode = decode
    })
    URL.createObjectURL = () => 'blob:made-up'
    URL.revokeObjectURL = () => {}
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('fits inside 1600 px, keeps the shape and never enlarges', () => {
    expect(fitInside(4000, 3000)).toEqual({ width: 1600, height: 1200 })
    expect(fitInside(3000, 4000)).toEqual({ width: 1200, height: 1600 })
    expect(fitInside(800, 600)).toEqual({ width: 800, height: 600 })
    expect(fitInside(20_000, 2)).toEqual({ width: 1600, height: 1 })
  })

  it('makes a WebP of 1600 px', async () => {
    const drawImage = browserThatWrites(['image/webp', 'image/jpeg'])

    expect((await shrinkPhoto(new Blob())).type).toBe('image/webp')
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 1200)
  })

  it('makes a JPEG on an iPhone, where the browser cannot write WebP', async () => {
    browserThatWrites(['image/jpeg'])

    expect((await shrinkPhoto(new Blob())).type).toBe('image/jpeg')
  })

  it('lowers the quality until the API accepts the size', async () => {
    browserThatWrites(['image/webp'], (quality) => (quality > 0.6 ? MAX_BYTES + 1 : MAX_BYTES))

    expect((await shrinkPhoto(new Blob())).size).toBe(MAX_BYTES)
  })

  it('says when the file is not a photo', async () => {
    decode.mockRejectedValue(new Error('made-up'))

    await expect(shrinkPhoto(new Blob())).rejects.toBeInstanceOf(UnreadablePhotoError)
  })
})
