import type { CSSProperties } from 'vue'
import type { LetterElement } from '@/shared/contracts'

/** Where an element goes on its sheet. All of it is relative, so it fits a sheet of any size. */
export function elementBox({ x, y, width, height, rotation }: LetterElement): CSSProperties {
  return {
    left: percent(x - width / 2),
    top: percent(y - height / 2),
    width: percent(width),
    height: percent(height),
    rotate: `${rotation}deg`,
  }
}

function percent(fraction: number): string {
  // Rounded because 0.5 - 0.82 / 2 leaves a tail of decimals.
  return `${Number((fraction * 100).toFixed(4))}%`
}
