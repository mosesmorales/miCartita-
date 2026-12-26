import { describe, expect, it } from 'vitest'

import {
  drag,
  normalizeRotation,
  pinch,
  resizeFromCenter,
  rotateAroundCenter,
  snapRotation,
  type Placement,
} from './transform'

const start: Placement = { center: { x: 100, y: 100 }, scale: 1, rotation: 0 }

function expectPlacement(actual: Placement, expected: Placement) {
  expect(actual.center.x).toBeCloseTo(expected.center.x)
  expect(actual.center.y).toBeCloseTo(expected.center.y)
  expect(actual.scale).toBeCloseTo(expected.scale)
  expect(actual.rotation).toBeCloseTo(expected.rotation)
}

describe('gesture transforms', () => {
  it('drags by the distance the pointer travelled', () => {
    expectPlacement(drag(start, { x: 90, y: 95 }, { x: 120, y: 85 }), {
      ...start,
      center: { x: 130, y: 90 },
    })
  })

  it('scales with two fingers around their middle', () => {
    const result = pinch(
      start,
      [
        { x: 50, y: 100 },
        { x: 150, y: 100 },
      ],
      [
        { x: 0, y: 100 },
        { x: 200, y: 100 },
      ],
    )

    expectPlacement(result, { ...start, scale: 2 })
  })

  it('turns with two fingers and carries an off-centre element along', () => {
    const result = pinch(
      start,
      [
        { x: 0, y: 100 },
        { x: 100, y: 100 },
      ],
      [
        { x: 50, y: 50 },
        { x: 50, y: 150 },
      ],
    )

    expectPlacement(result, { center: { x: 50, y: 150 }, scale: 1, rotation: 90 })
  })

  it('moves when both fingers move together', () => {
    const result = pinch(
      start,
      [
        { x: 50, y: 100 },
        { x: 150, y: 100 },
      ],
      [
        { x: 60, y: 120 },
        { x: 160, y: 120 },
      ],
    )

    expectPlacement(result, { ...start, center: { x: 110, y: 120 } })
  })

  it('does not break when both fingers start on the same point', () => {
    const same = { x: 100, y: 100 }
    const result = pinch(start, [same, same], [same, { x: 200, y: 100 }])

    expect(result.scale).toBe(1)
  })

  it('resizes from the corner handle without moving the centre', () => {
    expectPlacement(resizeFromCenter(start, { x: 130, y: 140 }, { x: 160, y: 180 }), {
      ...start,
      scale: 2,
    })
  })

  it('rotates from the handle and settles on straight angles', () => {
    const above = { x: 100, y: 50 }

    expectPlacement(rotateAroundCenter(start, above, { x: 150, y: 100 }), {
      ...start,
      rotation: 90,
    })
    expectPlacement(rotateAroundCenter(start, above, { x: 101, y: 50 }), start)
  })

  it('normalizes and snaps rotations', () => {
    expect(normalizeRotation(270)).toBe(-90)
    expect(normalizeRotation(-190)).toBe(170)
    expect(normalizeRotation(180)).toBe(180)
    expect(snapRotation(-178)).toBe(180)
    expect(snapRotation(12)).toBe(12)
  })
})
