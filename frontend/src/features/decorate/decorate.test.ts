import { describe, expect, it } from 'vitest'
import { exampleLetters, type Letter, type LetterElement, type TextElement } from '@/shared/contracts'
import { getLatestThemes, getTheme } from '@/shared/themes'
import { decorate, isOrnament, replaceOrnaments, type Intensity, type Ornament } from './decorate'
import { isInside, overlaps, type Box } from './geometry'

const INTENSITIES: Intensity[] = ['simple', 'normal', 'lavish']
const SEEDS = Array.from({ length: 200 }, (_, seed) => seed)
const themes = getLatestThemes().map((kit) => kit.theme)
const [theme] = themes as [(typeof themes)[number]]

function text(changes: Partial<TextElement> = {}): TextElement {
  return {
    type: 'text',
    text: 'Hola, soy un texto inventado.',
    x: 0.5,
    y: 0.5,
    width: 0.8,
    height: 0.4,
    rotation: 0,
    fontSize: 0.06,
    ...changes,
  }
}

function letterWith(elements: LetterElement[], sheetRatio = 2): Letter {
  return { schemaVersion: 1, theme: { id: theme.id, version: 1 }, sheetRatio, elements }
}

function toBox(element: LetterElement, { sheetRatio }: Letter): Box {
  return {
    x: element.x,
    y: element.y * sheetRatio,
    width: element.width,
    height: element.height * sheetRatio,
    rotation: element.rotation,
  }
}

function exampleOf(id: string): Letter {
  return exampleLetters.find((letter) => letter.theme.id === id)!
}

/** The rules that every single result has to follow. */
function brokenRules(letter: Letter, ornaments: Ornament[]): string[] {
  const sheet = { width: 1, height: letter.sheetRatio }
  const byHand = letter.elements.filter((element) => !isOrnament(element))
  return ornaments.flatMap((ornament) => {
    const box = toBox(ornament, letter)
    return [
      ...byHand
        .filter((element) => overlaps(box, toBox(element, letter)))
        .map((element) => `${ornament.type} touches a ${element.type}`),
      ...(isInside(box, sheet) ? [] : [`${ornament.type} leaves the sheet`]),
      ...(Math.abs(ornament.rotation) <= 12 ? [] : [`${ornament.type} turns too much`]),
    ]
  })
}

describe.each(themes.map((each) => [each.id, each] as const))('%s', (id, theme) => {
  const example = exampleOf(id)
  const textOnly = { ...example, elements: example.elements.filter(({ type }) => type === 'text') }

  it.each(INTENSITIES)('%s: 200 seeds never touch the text nor leave the sheet', (intensity) => {
    // The example already has stickers placed by hand in its corners, so it has less room.
    for (const [letter, fewest] of [[textOnly, 3], [example, 1]] as const) {
      for (const seed of SEEDS) {
        const ornaments = decorate(letter, theme, seed, intensity)
        expect(brokenRules(letter, ornaments), `seed ${seed}`).toEqual([])
        expect(ornaments.length, `seed ${seed}`).toBeGreaterThanOrEqual(fewest)
      }
    }
  })

  it('only uses stickers of the theme', () => {
    const used = SEEDS.flatMap((seed) => decorate(textOnly, theme, seed))
      .filter((ornament) => ornament.type === 'sticker')
      .map((ornament) => ornament.sticker)

    expect(new Set(used)).toEqual(new Set(theme.stickers))
  })
})

describe('rules for unusual letters', () => {
  it.each<[string, Letter]>([
    ['tilted text', letterWith([text({ rotation: 25, height: 0.2 })])],
    ['a sheet wider than tall', letterWith([text({ height: 0.3 })], 0.5)],
    ['the longest sheet', letterWith([text({ height: 0.9 })], 6)],
    ['text that almost fills the sheet', letterWith([text({ width: 0.84, height: 0.92 })])],
    ['no text yet', letterWith([])],
  ])('%s', (_, letter) => {
    for (const intensity of INTENSITIES) {
      for (const seed of SEEDS) {
        expect(brokenRules(letter, decorate(letter, theme, seed, intensity))).toEqual([])
      }
    }
  })

  it('leaves the sheet alone when nothing fits', () => {
    const full = letterWith([text({ width: 1, height: 1 })])

    expect(decorate(full, theme, 1, 'lavish')).toEqual([])
  })

  it('never goes over the 200 elements that a letter may have', () => {
    const almostFull = letterWith(Array.from({ length: 198 }, () => text({ height: 0.1 })))

    expect(decorate(almostFull, theme, 1, 'lavish')).toHaveLength(2)
  })
})

describe('composition', () => {
  const letter = letterWith([text()])

  it('repeats itself with the same seed and changes with another', () => {
    const results = SEEDS.map((seed) => JSON.stringify(decorate(letter, theme, seed)))

    expect(SEEDS.map((seed) => JSON.stringify(decorate(letter, theme, seed)))).toEqual(results)
    expect(new Set(results).size).toBe(SEEDS.length)
  })

  it('gathers the ornaments in two opposite corners, and uses both diagonals', () => {
    const diagonals = SEEDS.map((seed) => {
      const corners = decorate(letter, theme, seed).map(({ x, y }) => (x < 0.5) === (y < 0.5))
      expect(new Set(corners).size, `seed ${seed}`).toBe(1)
      return corners[0]
    })

    expect(new Set(diagonals).size).toBe(2)
  })

  it('mixes sizes', () => {
    for (const intensity of INTENSITIES) {
      for (const seed of SEEDS) {
        const widths = decorate(letter, theme, seed, intensity)
          .filter(({ type }) => type === 'sticker')
          .map(({ width }) => width)
        expect(Math.max(...widths) / Math.min(...widths)).toBeGreaterThan(1.5)
      }
    }
  })

  it('adds more with each intensity', () => {
    for (const seed of SEEDS) {
      const [simple, normal, lavish] = INTENSITIES.map(
        (intensity) => decorate(letter, theme, seed, intensity).length,
      ) as [number, number, number]
      expect(simple).toBeLessThan(normal)
      expect(normal).toBeLessThan(lavish)
    }
  })
})

describe('trying again', () => {
  const letter = exampleOf('flores-prensadas')
  const { theme } = getTheme('flores-prensadas', 1)
  const byHand = letter.elements.filter((element) => !isOrnament(element))

  it('keeps what was placed by hand, on top and exactly as it was', () => {
    const before = structuredClone(letter)
    const ornaments = decorate(letter, theme, 1)

    expect(replaceOrnaments(letter, ornaments)).toEqual([...ornaments, ...byHand])
    expect(letter).toEqual(before)
  })

  it('does not depend on the ornaments that it replaces', () => {
    const decorated = { ...letter, elements: replaceOrnaments(letter, decorate(letter, theme, 1)) }

    expect(decorate(decorated, theme, 2)).toEqual(decorate(letter, theme, 2))
  })
})
