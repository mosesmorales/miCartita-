import type { Letter, TextElement } from '@/shared/contracts'

// One element for each line, so that the page can write them one after the other. The people in
// the letter and what they tell are made up.
const LINES: [text: string, y: number, options?: Partial<TextElement>][] = [
  ['Querida Vale:', 0.25, { fontSize: 0.098 }],
  ['Hoy pasé por las flores del', 0.37],
  ['mercado y me acordé de ti.', 0.445],
  ['Compré dos margaritas: una', 0.52],
  ['va en esta carta y la otra', 0.595],
  ['te espera en casa.', 0.67],
  ['Te quiere, Emi', 0.785, { fontSize: 0.088, x: 0.68, width: 0.46 }],
]

/** The letter that the home page writes, decorates, closes and delivers. */
export const storyLetter: Letter = {
  schemaVersion: 1,
  theme: { id: 'flores-prensadas', version: 1 },
  sheetRatio: 1.3,
  elements: LINES.map(([text, y, options]) => ({
    type: 'text',
    text,
    x: 0.5,
    y,
    width: 0.82,
    height: 0.075,
    rotation: 0,
    fontSize: 0.074,
    ...options,
  })),
}
