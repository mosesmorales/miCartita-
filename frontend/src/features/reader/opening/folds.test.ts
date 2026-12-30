import { describe, expect, it } from 'vitest'
import { exampleLetters } from '@/shared/contracts'
import { foldOf, pieceOf } from './folds'

/** An envelope is 0.7 times as tall as it is wide. */
const ENVELOPE = 0.7

describe('foldOf', () => {
  it.each([0.5, 0.7, 0.71, 1.4, 2, 3.3, 6])('folds a sheet of ratio %d until it fits in the envelope', (ratio) => {
    for (const opening of ['roll', 'accordion', 'window'] as const) {
      const { panels, base, up, down } = foldOf(opening, ratio)

      expect(ratio / panels).toBeLessThanOrEqual(ENVELOPE)
      expect(base - up).toBe(0)
      expect(base + down).toBeLessThan(panels)
    }
  })

  it('opens a window to both sides only when there is something to unfold', () => {
    expect(foldOf('window', 0.6)).toMatchObject({ up: 0, down: 0 })
    expect(foldOf('window', 1.2)).toMatchObject({ up: 1, down: 0 })
    expect(foldOf('window', 2)).toMatchObject({ up: 1, down: 1 })
  })

  it('does not fold a parchment', () => {
    expect(foldOf('scroll', 6)).toMatchObject({ panels: 1, up: 0, down: 0 })
  })
})

describe('pieceOf', () => {
  it.each(exampleLetters)('leaves nothing of the letter $theme.id out', (letter) => {
    const pieces = [0, 1, 2].map((panel) => pieceOf(letter, 3, panel).elements)

    expect(new Set(pieces.flat())).toEqual(new Set(letter.elements))
  })

  it('leaves out what is on the other parts', () => {
    const letter = exampleLetters[0]!
    const element = { ...letter.elements[0]!, y: 0.1, width: 0.1, height: 0.05 }
    const small = { ...letter, elements: [element] }

    expect(pieceOf(small, 3, 0).elements).toHaveLength(1)
    expect(pieceOf(small, 3, 2).elements).toHaveLength(0)
  })
})
