/**
 * Gesture math, in sheet pixels. The caller converts to and from the relative
 * units the letter is stored in, so none of this depends on the sheet's size.
 */
export interface Point {
  readonly x: number
  readonly y: number
}

export interface Placement {
  /** Centre of the element. */
  readonly center: Point
  /** Multiplier over the size the element had when the gesture started. */
  readonly scale: number
  /** Degrees, clockwise. */
  readonly rotation: number
}

const SNAP_DEGREES = 3

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function angle(from: Point, to: Point): number {
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** Keeps a rotation in (-180, 180]. */
export function normalizeRotation(degrees: number): number {
  const turned = ((degrees % 360) + 360) % 360
  return turned > 180 ? turned - 360 : turned
}

/** Settles on straight angles when the element is almost there. */
export function snapRotation(degrees: number): number {
  const rotation = normalizeRotation(degrees)
  const nearest = Math.round(rotation / 90) * 90
  return Math.abs(rotation - nearest) <= SNAP_DEGREES ? normalizeRotation(nearest) : rotation
}

export function drag(start: Placement, from: Point, to: Point): Placement {
  return {
    ...start,
    center: { x: start.center.x + to.x - from.x, y: start.center.y + to.y - from.y },
  }
}

/** Two fingers: the element follows them as if it were stuck to both. */
export function pinch(
  start: Placement,
  from: readonly [Point, Point],
  to: readonly [Point, Point],
): Placement {
  const startDistance = distance(...from)
  const factor = startDistance > 0 ? distance(...to) / startDistance : 1
  const turn = angle(...to) - angle(...from)

  const fromMiddle = midpoint(...from)
  const toMiddle = midpoint(...to)
  const radians = (turn * Math.PI) / 180
  const offset = { x: start.center.x - fromMiddle.x, y: start.center.y - fromMiddle.y }

  return {
    center: {
      x: toMiddle.x + factor * (offset.x * Math.cos(radians) - offset.y * Math.sin(radians)),
      y: toMiddle.y + factor * (offset.x * Math.sin(radians) + offset.y * Math.cos(radians)),
    },
    scale: start.scale * factor,
    rotation: normalizeRotation(start.rotation + turn),
  }
}

/** The corner handle: grows or shrinks around the centre. */
export function resizeFromCenter(start: Placement, from: Point, to: Point): Placement {
  const startDistance = distance(start.center, from)
  if (startDistance === 0) return start
  return { ...start, scale: (start.scale * distance(start.center, to)) / startDistance }
}

/** The rotation handle: turns around the centre. */
export function rotateAroundCenter(start: Placement, from: Point, to: Point): Placement {
  const turn = angle(start.center, to) - angle(start.center, from)
  return { ...start, rotation: snapRotation(start.rotation + turn) }
}
