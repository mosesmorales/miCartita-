import { expect, it } from 'vitest'
import { createLayout } from './layout'
import { layoutPhrase } from './phrase'
import { LINK } from './testing'

const layout = createLayout(LINK, true)
/** Every letter is 0.4 of the font size wide. */
const measure = (text: string) => text.length * 0.4

it('writes a short phrase in one large line', () => {
  const { lines, fontSize } = layoutPhrase('  Un abrazo ', layout, measure)

  expect(lines.map((line) => line.text)).toEqual(['Un abrazo'])
  expect(fontSize).toBeGreaterThan(6)
})

it('cuts a long phrase in two lines of a similar length', () => {
  const { lines } = layoutPhrase('Para Lucía, con mucho cariño', layout, measure)

  expect(lines.map((line) => line.text)).toEqual(['Para Lucía, con', 'mucho cariño'])
})

it('keeps any phrase under the QR and inside the paper', () => {
  for (const phrase of ['Hola', 'Supercalifragilisticoespialidoso'.repeat(2), 'ab '.repeat(20)]) {
    const { lines, fontSize } = layoutPhrase(phrase, layout, measure)

    for (const { text, y } of lines) {
      expect(measure(text) * fontSize).toBeLessThanOrEqual(layout.clean)
      expect(y - fontSize * 0.75).toBeGreaterThan(layout.clean)
      expect(y + fontSize * 0.25).toBeLessThan(layout.clean + layout.phraseRoom + 2.7)
    }
  }
})
