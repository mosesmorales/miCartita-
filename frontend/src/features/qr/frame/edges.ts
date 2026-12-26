import type { Theme } from '@/shared/contracts'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

type Point = [x: number, y: number]

/** The outline of the piece of paper, as the `d` of an SVG path. All lengths are in modules of the QR. */
export function edgePath(frame: Theme['qr']['frame'], box: Box, seed: string): string {
  switch (frame) {
    case 'borde-rasgado':
      return tornEdge(box, random(seed))
    case 'borde-perforado':
      return perforatedEdge(box)
    case 'borde-redondeado':
      return roundedEdge(box, 4)
  }
}

export function roundedEdge({ x, y, width, height }: Box, radius: number): string {
  const corner = (dx: number, dy: number) => `a${radius} ${radius} 0 0 1 ${dx} ${dy}`
  return (
    `M${round(x + radius)} ${round(y)}` +
    `h${round(width - 2 * radius)}${corner(radius, radius)}` +
    `v${round(height - 2 * radius)}${corner(-radius, radius)}` +
    `h${round(2 * radius - width)}${corner(-radius, -radius)}` +
    `v${round(2 * radius - height)}${corner(radius, -radius)}z`
  )
}

/** A long, slow wave for the hand that tears and small jitter for the fibers. */
function tornEdge(box: Box, next: () => number): string {
  const waves = [0.35, 0.8, 1.7].map((frequency) => ({
    frequency,
    height: 0.26 / (1 + frequency),
    phase: next() * 2 * Math.PI,
  }))
  const points = walk(box, 0.55).map(([point, normal, distance]): Point => {
    const wave = waves.reduce(
      (sum, { frequency, height, phase }) => sum + height * Math.sin(distance * frequency + phase),
      0,
    )
    const offset = wave + (next() - 0.5) * 0.24
    return [point[0] + normal[0] * offset, point[1] + normal[1] * offset]
  })
  return `M${points.map((point) => point.map(round).join(' ')).join('L')}z`
}

/** Points along the box, clockwise from the top left corner, each with the direction that leaves the box. */
function walk({ x, y, width, height }: Box, step: number): [Point, normal: Point, distance: number][] {
  const sides: [start: Point, direction: Point, length: number][] = [
    [[x, y], [1, 0], width],
    [[x + width, y], [0, 1], height],
    [[x + width, y + height], [-1, 0], width],
    [[x, y + height], [0, -1], height],
  ]
  let walked = 0
  return sides.flatMap(([start, direction, length]) => {
    const count = Math.round(length / step)
    const points = Array.from({ length: count }, (_, i): [Point, Point, number] => {
      const along = (i / count) * length
      return [
        [start[0] + direction[0] * along, start[1] + direction[1] * along],
        [direction[1], -direction[0]],
        walked + along,
      ]
    })
    walked += length
    return points
  })
}

/** The bites of a postage stamp: half circles, the same distance apart on the four sides. */
function perforatedEdge({ x, y, width, height }: Box): string {
  const bite = 0.72
  const side = (length: number, [dx, dy]: Point) => {
    const count = Math.round(length / 2.4)
    const paper = (length / count - 2 * bite) / 2
    const line = `l${round(dx * paper)} ${round(dy * paper)}`
    const hole = `a${bite} ${bite} 0 0 0 ${round(dx * 2 * bite)} ${round(dy * 2 * bite)}`
    return (line + hole + line).repeat(count)
  }
  return (
    `M${round(x)} ${round(y)}` +
    side(width, [1, 0]) +
    side(height, [0, 1]) +
    side(width, [-1, 0]) +
    side(height, [0, -1]) +
    'z'
  )
}

/** Repeatable random numbers, from 0 to 1: the same letter always gets the same torn edge (mulberry32). */
function random(seed: string): () => number {
  let state = 0
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 0x5bd1e995)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}
