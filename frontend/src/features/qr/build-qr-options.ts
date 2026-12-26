import type { CornerDotType, ExtensionFunction, Options, TypeNumber } from 'qr-code-styling'
import type { Theme } from '@/shared/contracts'
import { createFrame } from './frame'
import { createLayout, type QrLayout, UNIT } from './layout'
import { checkLink } from './links'
import {
  checkCenterSize,
  checkColors,
  checkErrorCorrection,
  checkPrintSize,
  checkQuietZone,
  MAX_CENTER_SIZE,
  QUIET_MODULES,
  type QrColors,
} from './rules'
import type { ThemeArt } from './theme-art'

export interface QrDesign {
  /** For `new QRCodeStyling(options)`. */
  options: Options
  /** For `qr.applyExtension(frame)`. */
  frame: ExtensionFunction
  layout: QrLayout
}

export interface QrDesignOptions {
  /** Without it there are no stickers, texture or round dots: the version for when the other one fails. */
  decorated?: boolean
  /** Leaves room under the QR for the phrase of the card. */
  withPhrase?: boolean
}

/**
 * What goes inside each corner square. Readers look for 1:1:3:1:1 also along the diagonals, and
 * inside a rounded square a circle breaks that ratio more than a smaller rounded square.
 */
const cornerCenters = {
  square: 'square',
  dot: 'dot',
  'extra-rounded': 'extra-rounded',
} satisfies Record<Theme['qr']['corners'], CornerDotType>

/** Translates a theme into the options of qr-code-styling, once it checks the rules of plan.md. */
export function buildQrOptions(
  art: ThemeArt,
  url: string,
  { decorated = true, withPhrase = false }: QrDesignOptions = {},
): QrDesign {
  const { qr } = art.theme
  const colors = qrColors(art.theme)
  const layout = createLayout(url, withPhrase)
  const dots = decorated ? qr.dots : 'square'
  const corners = decorated ? qr.corners : 'square'

  const options = {
    type: 'svg',
    data: url,
    width: layout.clean * UNIT,
    height: layout.clean * UNIT,
    margin: QUIET_MODULES * UNIT,
    qrOptions: { typeNumber: layout.version as TypeNumber, mode: 'Byte', errorCorrectionLevel: 'H' },
    dotsOptions: { type: dots, color: colors.dots },
    cornersSquareOptions: { type: corners, color: colors.dots },
    cornersDotOptions: { type: cornerCenters[corners], color: colors.dots },
    backgroundOptions: { color: colors.background },
    imageOptions: { imageSize: MAX_CENTER_SIZE, margin: UNIT / 2, saveAsBlob: false },
    ...(decorated && { image: toDataUrl(art.stickers[qr.center]!) }),
  } satisfies Options

  checkLink(options.data)
  checkColors(colors)
  checkErrorCorrection(options.qrOptions.errorCorrectionLevel)
  checkCenterSize(options.imageOptions.imageSize)
  checkQuietZone(options.margin / UNIT)
  checkPrintSize(layout.printMm.code, layout.modules)

  return { options, layout, frame: createFrame({ art, colors, layout, seed: url, decorated }) }
}

/** On dark paper the QR goes on its light label, never light on dark. */
function qrColors({ ink, paper, qr }: Theme): QrColors {
  return qr.label
    ? { dots: qr.label.ink, background: qr.label.color }
    : { dots: ink, background: paper.color }
}

function toDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
