import { describe, expect, it } from 'vitest'

import type { Keyed } from '../model/draft'
import { applyPlacement, scaleElement, stretch, toPlacement } from './placement'

const sheet = { width: 400, height: 800 }

const text: Keyed = {
  key: 't',
  type: 'text',
  text: 'Hola',
  x: 0.5,
  y: 0.5,
  width: 0.5,
  height: 0.1,
  rotation: 0,
  fontSize: 0.1,
}
const sticker: Keyed = {
  key: 's',
  type: 'sticker',
  sticker: 'hoja',
  x: 0.25,
  y: 0.5,
  width: 0.2,
  height: 0.1,
  rotation: 10,
}

describe('placement', () => {
  it('goes to pixels and back without changing the element', () => {
    expect(applyPlacement(sticker, toPlacement(sticker, sheet), sheet)).toEqual(sticker)
  })

  it('keeps the centre on the sheet', () => {
    const placed = applyPlacement(
      sticker,
      { center: { x: -50, y: 9000 }, scale: 1, rotation: 0 },
      sheet,
    )

    expect(placed).toMatchObject({ x: 0, y: 1 })
  })

  it('scales a text with its letters, up to the limits of the contract', () => {
    expect(scaleElement(text, 1.5)).toMatchObject({ width: 0.75, fontSize: 0.15000000000000002 })
    expect(scaleElement(text, 100)).toMatchObject({ width: 1, fontSize: 0.2 })
    expect(scaleElement(text, 0.01)).toMatchObject({ fontSize: 0.045 })
  })

  it('never makes something too small to touch or larger than the sheet', () => {
    expect(scaleElement(sticker, 0.001).width).toBeCloseTo(0.06)
    expect(scaleElement(sticker, 1000).width).toBeCloseTo(1)
  })

  it('stretches from one side and leaves the other in place', () => {
    const wider = stretch(text, { x: 300, y: 400 }, { x: 340, y: 400 }, sheet)

    expect(wider.width).toBeCloseTo(0.6)
    expect(wider.x - wider.width / 2).toBeCloseTo(text.x - text.width / 2)
    expect(wider).toMatchObject({ fontSize: 0.1, height: 0.1 })
  })

  it('stretches along the turned axis', () => {
    const upright = { ...text, rotation: 90 }
    const longer = stretch(upright, { x: 200, y: 500 }, { x: 200, y: 540 }, sheet)

    expect(longer.width).toBeCloseTo(0.6)
    expect(longer.x).toBeCloseTo(0.5)
    expect(longer.y).toBeCloseTo(0.525)
  })
})
