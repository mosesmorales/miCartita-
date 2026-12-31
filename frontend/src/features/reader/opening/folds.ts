import type { Letter, LetterElement } from '@/shared/contracts'
import type { Opening } from '../scene/scenes'

/** How a sheet is folded to fit in its envelope. */
export interface Fold {
  /** Equal parts of the sheet. */
  panels: number
  /** The part that all the others fold over, from 0. It is the one that comes out of the envelope. */
  base: number
  /** Parts that unfold upwards and downwards from it. */
  up: number
  down: number
}

/** An envelope is 0.7 times as tall as it is wide. */
const TALLEST_PANEL = 0.7
/** Three are enough to fill a screen. The rest of a very long letter is out of sight by then. */
const MOST_FLAPS = 3

export function foldOf(opening: Opening, sheetRatio: number): Fold {
  if (opening === 'scroll') return { panels: 1, base: 0, up: 0, down: 0 }
  const panels = Math.max(1, Math.ceil(sheetRatio / TALLEST_PANEL))
  const up = opening === 'window' && panels > 1 ? 1 : 0
  return { panels, base: up, up, down: Math.min(panels - 1, MOST_FLAPS) - up }
}

/** What is on one of the panels, so that each copy of the letter draws only its part. */
export function pieceOf(letter: Letter, panels: number, panel: number): Letter {
  const reaches = ({ y, width, height }: LetterElement) => {
    // Turned in any way, it stays inside this circle. Stickers have a shadow, too.
    const radius = Math.hypot(width / letter.sheetRatio, height) / 2 + 0.01
    return y + radius > panel / panels && y - radius < (panel + 1) / panels
  }
  return { ...letter, elements: letter.elements.filter(reaches) }
}
