import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { exampleLetters, examplePhotoUrl, type Letter, type LetterElement } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'
import { elementBox, LetterCanvas } from '.'

const place = { x: 0.5, y: 0.5, width: 0.4, height: 0.2, rotation: 0 }
const photo: LetterElement = {
  ...place,
  type: 'photo',
  photoId: '5b0f6f7e-3c1d-4e2a-9a51-0d6c2f1b7a10',
}

function letterWith(...elements: LetterElement[]): Letter {
  return {
    schemaVersion: 1,
    theme: { id: 'flores-prensadas', version: 1 },
    sheetRatio: 2,
    elements,
  }
}

function draw(letter: Letter, props = {}) {
  const theme = getTheme(letter.theme.id, letter.theme.version)
  return mount(LetterCanvas, { props: { letter, theme, photoUrl: examplePhotoUrl, ...props } })
}

describe('elementBox', () => {
  it('turns the center of an element into the corner of its box', () => {
    const box = elementBox({ ...photo, x: 0.61, y: 0.119, width: 0.62, height: 0.038, rotation: -3 })

    expect(box).toEqual({
      left: '30%',
      top: '10%',
      width: '62%',
      height: '3.8%',
      rotate: '-3deg',
    })
  })
})

describe('LetterCanvas', () => {
  it.each(exampleLetters.map((letter) => [letter.theme.id, letter] as const))(
    'draws every element of the example of %s, in order',
    (_, letter) => {
      const kinds = draw(letter)
        .findAll('[data-element-id]')
        .map((element) => element.element.firstElementChild!.className)

      expect(kinds).toEqual(letter.elements.map((element) => element.type))
    },
  )

  it('writes the text as it is, never as HTML', () => {
    const text = 'Hola <b>Ana</b>,\n\n¿cómo estás?'
    const canvas = draw(letterWith({ ...place, type: 'text', fontSize: 0.06, text }))

    expect(canvas.get('p').element.textContent).toBe(text)
    expect(canvas.find('b').exists()).toBe(false)
  })

  it('describes the photos to a screen reader, and keeps the decoration quiet', () => {
    const canvas = draw(
      letterWith(
        { ...place, type: 'sticker', sticker: 'hoja' },
        { ...photo, alt: 'Un perro dormido' },
        photo,
      ),
    )

    expect(canvas.findAll('img').map((image) => image.attributes('alt'))).toEqual([
      '',
      'Un perro dormido',
      'Foto',
    ])
  })

  it('leaves the frame empty while a photo has no address', () => {
    const canvas = draw(letterWith(photo), { photoUrl: () => undefined })

    expect(canvas.get('img').attributes()).not.toHaveProperty('src')
  })

  it('names the elements by their position, or as it is told', async () => {
    const canvas = draw(letterWith(photo, photo))
    const names = () =>
      canvas.findAll('[data-element-id]').map((box) => box.attributes('data-element-id'))
    expect(names()).toEqual(['0', '1'])

    await canvas.setProps({ elementId: (_: LetterElement, index: number) => `foto-${index}` })
    expect(names()).toEqual(['foto-0', 'foto-1'])
  })

  it('moves an element without drawing it again', async () => {
    const canvas = draw(letterWith(photo))
    const box = canvas.get<HTMLElement>('[data-element-id]').element
    const image = canvas.get('img').element

    await canvas.setProps({ letter: letterWith({ ...photo, x: 0.7, rotation: 5 }) })

    expect(canvas.get('[data-element-id]').element).toBe(box)
    expect(canvas.get('img').element).toBe(image)
    expect(box.style.left).toBe('50%')
  })
})
