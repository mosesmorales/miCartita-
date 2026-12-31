import type { CSSProperties } from 'vue'
import { drawingOf, type Shape } from './shapes'

/** A handful of small things that move together. */
export interface Flurry {
  shapes: Shape[]
  colors: string[]
  /** From the smallest to the biggest, in rem. */
  size: [number, number]
  motion: 'fall' | 'rise' | 'drift' | 'twinkle'
}

/**
 * Where each one is and how it moves, as variables for the styles. It looks random and is always
 * the same, so a letter opens the same way every time.
 */
export function scatter({ shapes, colors, size }: Flurry, amount: number, seed: number): CSSProperties[] {
  const random = randomFrom(seed)
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]!
  return Array.from({ length: amount }, (_, index) => ({
    '--image': drawingOf(pick(shapes), pick(colors)),
    '--size': `${(size[0] + (size[1] - size[0]) * random() ** 1.6).toFixed(2)}rem`,
    // One in each strip of the screen, so that they never pile up on one side.
    '--x': (((index * 0.618) % 1) * 0.94 + random() * 0.06).toFixed(3),
    '--y': random().toFixed(3),
    '--pace': random().toFixed(3),
    '--turn': `${random() < 0.5 ? '-' : ''}${Math.round(200 + random() * 400)}deg`,
    '--axis': `${random().toFixed(2)} ${random().toFixed(2)} 0.4`,
  }))
}

/** Numbers from 0 to 1 (mulberry32). */
function randomFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
