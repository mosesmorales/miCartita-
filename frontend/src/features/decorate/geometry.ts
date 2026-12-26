/**
 * Rotated rectangles on the sheet.
 *
 * Every length here is a fraction of the sheet's *width*, in both directions.
 * The letter stores `y` as a fraction of the height, but turning a rectangle
 * only keeps its shape when both axes use the same unit.
 */
export interface Box extends Point {
  width: number
  height: number
  /** Degrees, clockwise around the center, which is at `x` and `y`. */
  rotation: number
}

export interface Point {
  x: number
  y: number
}

export interface Sheet {
  width: number
  height: number
}

/** Rounding errors smaller than this do not turn touching into overlapping. */
const TOLERANCE = 1e-9

export function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

/** The same box with `margin` added on each side. */
export function grow(box: Box, margin: number): Box {
  return { ...box, width: box.width + margin * 2, height: box.height + margin * 2 }
}

/** Half of the length that the box takes up along a direction given in degrees. */
function halfExtent(box: Box, direction: number): number {
  const angle = ((box.rotation - direction) * Math.PI) / 180
  return (Math.abs(box.width * Math.cos(angle)) + Math.abs(box.height * Math.sin(angle))) / 2
}

/** Distance between two centers along a direction given in degrees. */
function offset(first: Point, second: Point, direction: number): number {
  const angle = (direction * Math.PI) / 180
  return Math.abs((second.x - first.x) * Math.cos(angle) + (second.y - first.y) * Math.sin(angle))
}

/**
 * How deep two boxes sink into each other: the shortest push that would
 * separate them, or 0 if they are apart.
 *
 * Two boxes are apart when there is a gap along one of their four sides
 * (separating axis theorem).
 */
export function penetration(first: Box, second: Box): number {
  let shortest = Infinity
  for (const side of [first.rotation, first.rotation + 90, second.rotation, second.rotation + 90]) {
    const depth = halfExtent(first, side) + halfExtent(second, side) - offset(first, second, side)
    if (depth <= TOLERANCE) return 0
    shortest = Math.min(shortest, depth)
  }
  return shortest
}

export function overlaps(first: Box, second: Box): boolean {
  return penetration(first, second) > 0
}

/** How much of the length of `strip`, from 0 to 1, lies beside or under `other`. */
export function coveredLength(strip: Box, other: Box): number {
  const gap = offset(strip, other, strip.rotation)
  const reach = halfExtent(other, strip.rotation)
  const half = strip.width / 2
  return Math.max(0, Math.min(half, gap + reach) - Math.max(-half, gap - reach)) / strip.width
}

/** Whether the whole box, already turned, stays `margin` away from every edge. */
export function isInside(box: Box, sheet: Sheet, margin = 0): boolean {
  const reachX = halfExtent(box, 0) + margin - TOLERANCE
  const reachY = halfExtent(box, 90) + margin - TOLERANCE
  return (
    box.x >= reachX &&
    box.y >= reachY &&
    box.x <= sheet.width - reachX &&
    box.y <= sheet.height - reachY
  )
}
