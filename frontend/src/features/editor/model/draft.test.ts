import { describe, expect, it } from 'vitest'

import { exampleLetters, type Letter } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'

import {
  applyDecoration,
  changeTheme,
  contentRatio,
  createDraft,
  duplicateElement,
  findElement,
  fitText,
  isEmptyDraft,
  isOverflowing,
  removeElement,
  reorderElement,
  resizeSheet,
  toDraft,
  toLetter,
  updateElement,
  type Draft,
  type Keyed,
} from './draft'

const flowers = getTheme('flores-prensadas', 1)
const night = getTheme('noche-estrellada', 1)

function draftWith(...elements: Keyed[]): Draft {
  return {
    schemaVersion: 1,
    theme: { id: 'flores-prensadas', version: 1 },
    sheetRatio: 2,
    elements,
  }
}

function text(key: string, y: number, height: number, words = 'Texto inventado'): Keyed {
  return {
    key,
    type: 'text',
    text: words,
    x: 0.5,
    y,
    width: 0.8,
    height,
    rotation: 0,
    fontSize: 0.06,
  }
}

function sticker(key: string, y: number, extra: { auto?: boolean } = {}): Keyed {
  return {
    key,
    type: 'sticker',
    sticker: 'hoja',
    x: 0.5,
    y,
    width: 0.2,
    height: 0.1,
    rotation: 0,
    ...extra,
  }
}

const top = (draft: Draft, key: string) => {
  const element = findElement(draft, key)!
  return (element.y - element.height / 2) * draft.sheetRatio
}
const bottom = (draft: Draft, key: string) => {
  const element = findElement(draft, key)!
  return (element.y + element.height / 2) * draft.sheetRatio
}

describe('draft and letter', () => {
  it.each(exampleLetters.map((letter) => [letter.theme.id, letter] as const))(
    'opens and saves the example of %s without changing it',
    (_, letter) => {
      expect(toLetter(toDraft(letter))).toEqual(letter)
    },
  )

  it('starts with places to write that are not part of the letter', () => {
    const draft = createDraft(flowers)

    expect(draft.elements.length).toBeGreaterThan(0)
    expect(isEmptyDraft(draft)).toBe(true)
    expect(toLetter(draft).elements).toEqual([])
  })

  it('swaps the photos that were uploaded meanwhile', () => {
    const photo: Keyed = {
      key: 'p',
      type: 'photo',
      photoId: 'local',
      x: 0.5,
      y: 0.5,
      width: 0.5,
      height: 0.3,
      rotation: 0,
    }
    const letter = toLetter(draftWith(photo), new Map([['local', 'uploaded']]))

    expect(letter.elements[0]).toMatchObject({ photoId: 'uploaded' })
  })

  it('drops the characters that the database refuses', () => {
    const letter = toLetter(draftWith(text('t', 0.5, 0.1, 'Hola \ud83d\ude42 y \ud83d adiós\0')))

    expect(letter.elements[0]).toMatchObject({ text: 'Hola \ud83d\ude42 y  adiós' })
  })

  it('never saves a value outside the contract', () => {
    const letter: Letter = toLetter(draftWith({ ...sticker('s', 1.2), width: 1.3, rotation: 200 }))

    expect(letter.elements[0]).toMatchObject({ y: 0.95, width: 1, rotation: 180 })
  })
})

describe('elements', () => {
  it('makes an automatic decoration mine as soon as I change it', () => {
    const draft = draftWith(sticker('a', 0.2, { auto: true }), sticker('b', 0.4, { auto: true }))
    const moved = updateElement(draft, 'a', (element) => ({ ...element, x: 0.1 }))

    expect(moved.elements[0]).not.toHaveProperty('auto')
    expect(moved.elements[1]).toHaveProperty('auto', true)
  })

  it('takes only the decorations from the automatic result', () => {
    const draft = draftWith(sticker('old', 0.2, { auto: true }), text('t', 0.5, 0.1), text('empty', 0.8, 0.1, ''))
    const automatic = { ...toLetter(draftWith(sticker('new', 0.9, { auto: true }))).elements[0]! }
    const decorated = applyDecoration(draft, [automatic, ...toLetter(draft).elements.slice(1)])

    expect(decorated.elements[0]).toMatchObject({ ...automatic, key: expect.any(String) })
    expect(decorated.elements.slice(1)).toEqual(draft.elements.slice(1))
  })

  it('returns the same draft when nothing changed', () => {
    const draft = draftWith(sticker('a', 0.2))

    expect(updateElement(draft, 'a', (element) => element)).toBe(draft)
    expect(updateElement(draft, 'missing', (element) => ({ ...element, x: 0 }))).toBe(draft)
  })

  it('puts a copy on top, a little to the side', () => {
    const draft = duplicateElement(draftWith(sticker('a', 0.2, { auto: true }), text('t', 0.5, 0.1)), 'a', 'copy')

    expect(draft.elements.map((element) => element.key)).toEqual(['a', 't', 'copy'])
    expect(draft.elements[2]).not.toHaveProperty('auto')
    expect(draft.elements[2]!.x).toBeGreaterThan(0.5)
  })

  it('changes the painting order', () => {
    const draft = draftWith(sticker('a', 0.1), sticker('b', 0.2), sticker('c', 0.3))
    const order = (next: Draft) => next.elements.map((element) => element.key).join('')

    expect(order(reorderElement(draft, 'a', 'forward'))).toBe('bac')
    expect(order(reorderElement(draft, 'a', 'front'))).toBe('bca')
    expect(order(reorderElement(draft, 'c', 'backward'))).toBe('acb')
    expect(order(reorderElement(draft, 'c', 'back'))).toBe('cab')
    expect(reorderElement(draft, 'c', 'forward')).toBe(draft)
  })

  it('removes an element', () => {
    expect(removeElement(draftWith(sticker('a', 0.1)), 'a').elements).toEqual([])
  })
})

describe('sheet length', () => {
  it('leaves everything where it was when the sheet grows', () => {
    const draft = draftWith(sticker('a', 0.5))
    const longer = resizeSheet(draft, 4)

    expect(longer.sheetRatio).toBe(4)
    expect(top(longer, 'a')).toBeCloseTo(top(draft, 'a'))
    expect(bottom(longer, 'a')).toBeCloseTo(bottom(draft, 'a'))
  })

  it('knows how short the sheet can be', () => {
    expect(contentRatio(draftWith(sticker('a', 0.9)))).toBeCloseTo(2)
    expect(contentRatio(draftWith(sticker('a', 0.1)))).toBe(1)
  })
})

describe('text that grows', () => {
  const draft = draftWith(text('body', 0.2, 0.1), sticker('beside', 0.2), text('sign', 0.6, 0.1))

  it('keeps its top and pushes only what is below', () => {
    const grown = fitText(draft, 'body', 0.5)

    expect(top(grown, 'body')).toBeCloseTo(top(draft, 'body'))
    expect(bottom(grown, 'body')).toBeCloseTo(top(draft, 'body') + 0.5)
    expect(top(grown, 'beside')).toBeCloseTo(top(draft, 'beside'))
    expect(top(grown, 'sign')).toBeCloseTo(top(draft, 'sign') + 0.3)
    expect(grown.sheetRatio).toBe(2)
  })

  it('makes the sheet longer when it no longer fits', () => {
    const grown = fitText(draft, 'body', 2)

    expect(grown.sheetRatio).toBeCloseTo(bottom(grown, 'sign') + 0.1)
    expect(top(grown, 'body')).toBeCloseTo(top(draft, 'body'))
  })

  it('goes back to the same place when the words are deleted', () => {
    const back = fitText(fitText(draft, 'body', 2), 'body', 0.2)

    expect(top(back, 'sign')).toBeCloseTo(top(draft, 'sign'))
    expect(top(back, 'beside')).toBeCloseTo(top(draft, 'beside'))
  })

  it('stops at the longest sheet and says that it does not fit', () => {
    const grown = fitText(draft, 'body', 7)

    expect(grown.sheetRatio).toBe(6)
    expect(isOverflowing(grown)).toBe(true)
    expect(isOverflowing(draft)).toBe(false)
  })

  describe.each([
    ['at the top edge', 0],
    ['near the top', 0.3],
    ['near the end', 5],
  ])('past the longest sheet, from a text %s', (_, start) => {
    const ratio = 6
    const long = resizeSheet(draftWith(sticker('above', 0), text('body', 0, 0.1), text('sign', 0, 0.1)), ratio)
    const before: Draft = {
      ...long,
      elements: long.elements.map((element, index) => ({
        ...element,
        y: [0, start + 0.1, start + 0.4][index]! / ratio,
        height: 0.2 / ratio,
      })),
    }

    it.each([6.5, 13])('measuring it again changes nothing (%s)', (needed) => {
      const grown = fitText(before, 'body', needed)

      expect(fitText(grown, 'body', needed)).toBe(grown)
    })

    it('says that it does not fit, also after saving it', () => {
      const grown = fitText(before, 'body', 6.5)

      expect(isOverflowing(grown)).toBe(true)
      expect(isOverflowing(toDraft(toLetter(grown)))).toBe(true)
    })

    it('saves its beginning where it is, inside the contract', () => {
      const grown = fitText(before, 'body', 6.5)
      const [above, body, sign] = toLetter(grown).elements

      expect((body!.y - body!.height / 2) * ratio).toBeCloseTo(start, 2)
      expect(body!.height).toBeLessThanOrEqual(1)
      expect(body!.y).toBeLessThanOrEqual(1)
      expect(above).toMatchObject({ y: 0 })
      expect(sign!.y + sign!.height / 2).toBeCloseTo(1)
    })

    it('puts everything back when it is shortened', () => {
      const back = fitText(fitText(before, 'body', 6.5), 'body', 0.2)

      expect(top(back, 'body')).toBeCloseTo(top(before, 'body'))
      expect(top(back, 'sign')).toBeCloseTo(top(before, 'sign'))
      expect(isOverflowing(back)).toBe(false)
    })

    it('puts what was below under it when it is shortened after saving it', () => {
      const saved = toLetter(fitText(before, 'body', 6.5))
      const opened: Draft = { ...saved, elements: saved.elements.map((element, index) => ({ ...element, key: before.elements[index]!.key })) }
      const back = fitText(opened, 'body', 0.2)

      expect(top(back, 'body')).toBeCloseTo(start, 2)
      expect(top(back, 'sign')).toBeCloseTo(bottom(back, 'body'), 2)
      expect(top(back, 'above')).toBeCloseTo(top(before, 'above'), 2)
      expect(isOverflowing(back)).toBe(false)
    })
  })

  it('moves nothing else when the text that changes was at the end too', () => {
    const atTheEnd: Draft = { ...draftWith(sticker('beside', 0.95), text('sign', 0.95, 0.1)), sheetRatio: 6 }
    const grown = fitText(atTheEnd, 'sign', 0.8)

    expect(top(grown, 'beside')).toBeCloseTo(top(atTheEnd, 'beside'))
  })
})

describe('changing the theme', () => {
  it('turns each sticker into its counterpart', () => {
    const next = changeTheme(draftWith(sticker('a', 0.2), text('t', 0.5, 0.1)), flowers, night)

    expect(next.theme).toEqual({ id: 'noche-estrellada', version: 1 })
    expect(next.elements[0]).toMatchObject({ sticker: 'estrella' })
    expect(next.elements[1]).toMatchObject({ text: 'Texto inventado' })
  })
})
