import type { Letter, LetterElement, StickerElement, TapeElement, Theme } from '@/shared/contracts'
import { compose, type Piece, type Recipe } from './compose'
import type { Box, Sheet } from './geometry'
import { createRandom } from './random'

export type Intensity = 'simple' | 'normal' | 'lavish'

/** A sticker or a strip of tape that the automatic decoration owns. */
export type Ornament = (StickerElement | TapeElement) & { auto: true }

/** The most elements that contracts/letter.schema.json accepts in a letter. */
const MAX_ELEMENTS = 200

const BIG = [0.26, 0.34] as const
const MEDIUM = [0.15, 0.2] as const
const SMALL = [0.11, 0.14] as const

const RECIPES: Record<Intensity, Recipe> = {
  simple: {
    main: [
      { stickers: [[0.22, 0.28], SMALL], tape: 0 },
      { stickers: [MEDIUM, SMALL], tape: 0 },
    ],
    accents: [],
  },
  normal: {
    main: [
      { stickers: [BIG, MEDIUM, SMALL], tape: 1 },
      { stickers: [[0.22, 0.28], MEDIUM, SMALL], tape: 0.4 },
    ],
    accents: [],
  },
  lavish: {
    main: [
      { stickers: [BIG, MEDIUM, MEDIUM, SMALL, SMALL], tape: 1 },
      { stickers: [BIG, MEDIUM, SMALL, SMALL], tape: 1 },
    ],
    accents: [
      { stickers: [MEDIUM, SMALL, SMALL], tape: 0 },
      { stickers: [MEDIUM, SMALL], tape: 0 },
    ],
  },
}

/**
 * Chooses and arranges ornaments for a letter. The same letter, theme, seed and
 * intensity always give the same ornaments.
 *
 * They never touch the text or anything placed by hand. The ones that an
 * earlier decoration left do not count, because the new ones replace them. When
 * the sheet has no room left, the list is shorter or even empty.
 */
export function decorate(
  letter: Letter,
  theme: Theme,
  seed: number,
  intensity: Intensity = 'normal',
): Ornament[] {
  const sheet: Sheet = { width: 1, height: letter.sheetRatio }
  const byHand = letter.elements.filter((element) => !isOrnament(element))
  return compose({
    sheet,
    occupied: byHand.map((element) => toBox(element, sheet)),
    stickers: theme.stickers,
    recipe: RECIPES[intensity],
    random: createRandom(seed),
  })
    .slice(0, Math.max(0, MAX_ELEMENTS - byHand.length))
    .map((piece) => toOrnament(piece, sheet))
}

/**
 * The elements of the letter with these ornaments instead of the ones it had.
 * They go under everything placed by hand, so text written later is never
 * hidden either.
 */
export function replaceOrnaments(letter: Letter, ornaments: readonly Ornament[]): LetterElement[] {
  return [...ornaments, ...letter.elements.filter((element) => !isOrnament(element))]
}

export function isOrnament(element: LetterElement): element is Ornament {
  return (element.type === 'sticker' || element.type === 'tape') && element.auto === true
}

function toBox(element: LetterElement, sheet: Sheet): Box {
  return {
    x: element.x * sheet.width,
    y: element.y * sheet.height,
    width: element.width * sheet.width,
    height: element.height * sheet.height,
    rotation: element.rotation,
  }
}

function toOrnament({ sticker, box }: Piece, sheet: Sheet): Ornament {
  const place = {
    x: round(box.x / sheet.width),
    y: round(box.y / sheet.height),
    width: round(box.width / sheet.width),
    height: round(box.height / sheet.height),
    rotation: Math.round(box.rotation * 10) / 10,
    auto: true as const,
  }
  return sticker === null ? { type: 'tape', ...place } : { type: 'sticker', sticker, ...place }
}

/** Four decimals move an ornament less than half a pixel, even on a large screen. */
function round(value: number): number {
  return Math.round(value * 10000) / 10000
}
