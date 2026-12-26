export const MAX_SIDE = 1600
/** What the API takes from any account: MAX_ACCOUNT_BYTES in the photos app. */
export const MAX_BYTES = 1.5 * 1024 * 1024

const QUALITIES = [0.82, 0.7, 0.55] as const

export class UnreadablePhotoError extends Error {
  constructor(options?: ErrorOptions) {
    super('The browser could not open the photo', options)
    this.name = 'UnreadablePhotoError'
  }
}

export function fitInside(width: number, height: number, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * Redraws the photo at a size that is good for the letter. Drawing it again
 * also drops the hidden data that phones add, such as where it was taken.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const picture = await open(url)
    const { width, height } = fitInside(picture.naturalWidth, picture.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new UnreadablePhotoError()
    // JPEG has no transparency and would turn it black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(picture, 0, 0, width, height)
    return await encode(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** An <img> opens everything that the browser can show, HEIC on iPhone too, and already upright. */
async function open(url: string): Promise<HTMLImageElement> {
  const picture = new Image()
  picture.src = url
  try {
    await picture.decode()
  } catch (cause) {
    throw new UnreadablePhotoError({ cause })
  }
  return picture
}

async function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of QUALITIES) {
    const blob = await toBlob(canvas, 'image/webp', quality)
    // Safari can't write WebP and answers with a PNG, so there it goes as JPEG.
    const photo = blob.type === 'image/webp' ? blob : await toBlob(canvas, 'image/jpeg', quality)
    if (photo.size <= MAX_BYTES) return photo
  }
  throw new UnreadablePhotoError()
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new UnreadablePhotoError())),
      type,
      quality,
    )
  })
}
