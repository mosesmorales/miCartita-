import { describe, expect, it } from 'vitest'
import { coveredLength, isInside, overlaps, penetration, type Box } from './geometry'

function box(x: number, y: number, width: number, height: number, rotation = 0): Box {
  return { x, y, width, height, rotation }
}

describe('overlaps', () => {
  it('tells apart boxes that cross, that touch and that are away', () => {
    const square = box(0, 0, 2, 2)

    expect(overlaps(square, box(1.5, 0, 2, 2))).toBe(true)
    expect(overlaps(square, box(2, 0, 2, 2))).toBe(false)
    expect(overlaps(square, box(3, 0, 2, 2))).toBe(false)
  })

  it('finds a box that lies entirely within another', () => {
    expect(overlaps(box(0, 0, 10, 10), box(1, 1, 1, 1, 30))).toBe(true)
  })

  it('follows the turned edges and not the box around them', () => {
    const diamond = box(0, 0, 2, 2, 45)

    // This corner is within the square that surrounds the diamond, but outside the diamond.
    expect(overlaps(diamond, box(1.2, 1.2, 0.8, 0.8))).toBe(false)
    // Turning made the diamond reach further along the axis: 1.41 instead of 1.
    expect(overlaps(diamond, box(1.7, 0, 0.8, 0.8))).toBe(true)
  })
})

it('measures how deep two boxes sink into each other', () => {
  expect(penetration(box(0, 0, 2, 2), box(1.5, 0, 2, 2))).toBeCloseTo(0.5)
  expect(penetration(box(0, 0, 2, 2), box(5, 0, 2, 2))).toBe(0)
})

it('measures how much of a strip another box covers', () => {
  expect(coveredLength(box(0, 0, 4, 1), box(2, 0, 2, 2))).toBeCloseTo(0.25)
  expect(coveredLength(box(0, 0, 4, 1), box(9, 0, 2, 2))).toBe(0)
})

it('counts the corners that stick out when a box turns', () => {
  const sheet = { width: 4, height: 4 }

  expect(isInside(box(1, 1, 2, 2), sheet)).toBe(true)
  expect(isInside(box(1, 1, 2, 2, 10), sheet)).toBe(false)
  expect(isInside(box(1, 1, 2, 2), sheet, 0.1)).toBe(false)
})
