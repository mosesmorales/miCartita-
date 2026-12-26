import QRCodeStyling from 'qr-code-styling'
import type { QrDesign } from './build-qr-options'

/** Runs qr-code-styling and returns the finished drawing as SVG source. */
export async function drawQr({ options, frame }: QrDesign): Promise<string> {
  // It draws as soon as it has data, so the link goes last, once the frame is in place.
  const qr = new QRCodeStyling({ ...options, data: '' })
  qr.applyExtension(frame)
  qr.update({ data: options.data })

  const file = await qr.getRawData('svg')
  if (!(file instanceof Blob)) throw new Error('qr-code-styling did not draw anything')
  return file.text()
}
