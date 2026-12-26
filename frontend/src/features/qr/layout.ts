import { QUIET_MODULES, QrRuleError } from './rules'

/** Units of the SVG that a module of the QR measures. */
export const UNIT = 10
/** The paper goes this far beyond the clean margin of the QR, in modules. */
export const PAPER_BAND = 5
/** The stickers can go a bit further than the paper. */
const FRAME_BAND = 8
/** Room under the QR for the phrase of the card, in modules. */
const PHRASE_ROOM = 10
/** What the whole drawing measures from side to side once it is printed. */
const PRINT_WIDTH_MM = 60

/** Bytes that fit in each version of a QR with error correction H, from version 1. */
const CAPACITY = [7, 14, 24, 34, 44, 58, 64, 84, 98, 119]

/** Where everything goes. The lengths are in modules, the size of a dot, unless they say mm. */
export interface QrLayout {
  version: number
  /** Dots per side of the code. */
  modules: number
  /** Side of the code with its clean margin. This square starts at 0, 0. */
  clean: number
  phraseRoom: number
  /** The whole drawing, stickers included. */
  view: { x: number; y: number; width: number; height: number }
  printMm: { width: number; height: number; code: number }
}

export function createLayout(url: string, withPhrase: boolean): QrLayout {
  const version = findVersion(url)
  const modules = 17 + 4 * version
  const clean = modules + 2 * QUIET_MODULES
  const phraseRoom = withPhrase ? PHRASE_ROOM : 0
  const width = clean + 2 * FRAME_BAND
  const height = width + phraseRoom
  const moduleMm = PRINT_WIDTH_MM / width
  return {
    version,
    modules,
    clean,
    phraseRoom,
    view: { x: -FRAME_BAND, y: -FRAME_BAND, width, height },
    printMm: { width: PRINT_WIDTH_MM, height: height * moduleMm, code: modules * moduleMm },
  }
}

function findVersion(url: string): number {
  const bytes = new TextEncoder().encode(url).length
  const version = CAPACITY.findIndex((capacity) => bytes <= capacity) + 1
  if (!version) {
    throw new QrRuleError(`El enlace tiene ${bytes} caracteres y es demasiado largo para un QR impreso.`)
  }
  return version
}
