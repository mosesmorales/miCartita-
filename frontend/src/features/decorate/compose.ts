import {
  coveredLength,
  distance,
  grow,
  isInside,
  overlaps,
  penetration,
  type Box,
  type Point,
  type Sheet,
} from './geometry'
import type { Random } from './random'

/** Something glued on the sheet. Without a sticker name, it is a strip of tape. */
export interface Piece {
  sticker: string | null
  box: Box
}

/** `[smallest, largest]`, as a fraction of the shorter side of the sheet. */
type Range = readonly [number, number]

export interface ClusterRecipe {
  /** Sizes of the stickers. The first one leads and the rest gather around it. */
  stickers: readonly Range[]
  /** Chance of a strip of tape coming out from under the leader. */
  tape: number
}

export interface Recipe {
  /** One cluster for each of two opposite corners. */
  main: readonly [ClusterRecipe, ClusterRecipe]
  /** Lighter clusters for the other two corners. */
  accents: readonly ClusterRecipe[]
}

export interface Composition {
  sheet: Sheet
  /** What no ornament may touch: the text and everything placed by hand. */
  occupied: readonly Box[]
  /** Names of the stickers of the theme. */
  stickers: readonly string[]
  recipe: Recipe
  random: Random
}

const MAX_ROTATION = 12

/** Air between an ornament and whatever it must not touch. */
const CLEARANCE = 0.012
/** Air between an ornament and the edge of the sheet. */
const EDGE_MARGIN = 0.012
/** On a 390 px phone this is about 29 px. Anything smaller reads as a speck. */
const SMALLEST_STICKER = 0.08
const TAPE_LENGTH: Range = [0.26, 0.38]
const SHORTEST_TAPE = 0.2
const TAPE_HEIGHT = 0.08
/** How far from its corner a cluster may spread, along each edge. */
const REACH = 0.48
/** How far a sticker may overlap another piece, as a fraction of the shortest side of both. */
const TUCK = 0.2
/** How much of its strip of tape the leader hides. */
const TAPE_COVER: Range = [0.1, 0.45]
const SHRINK = 0.86
const TRIES_PER_SIZE = 48

type Corner = readonly [horizontal: 0 | 1, vertical: 0 | 1]

const DIAGONALS: readonly (readonly [Corner, Corner])[] = [
  [
    [0, 0],
    [1, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ],
]

/** Arranges the ornaments of a sheet, in the order in which they are painted. */
export function compose(composition: Composition): Piece[] {
  const { recipe, random } = composition
  const [main, others] = chooseDiagonals(composition)
  const corners = [...random.shuffle(main), ...random.shuffle(others)]
  const pieces: Piece[] = []
  for (const [index, cluster] of [...recipe.main, ...recipe.accents].entries()) {
    const corner = corners[index]
    if (corner) pieces.push(...placeCluster(corner, cluster, pieces, composition))
  }
  return pieces
}

/** A random diagonal goes first, unless the other one has far more room. */
function chooseDiagonals(composition: Composition) {
  const [first, second] = composition.random.shuffle(DIAGONALS) as [
    readonly [Corner, Corner],
    readonly [Corner, Corner],
  ]
  const room = (diagonal: readonly [Corner, Corner]) =>
    Math.min(...diagonal.map((corner) => roomAt(corner, composition)))
  return room(first) * 2 < room(second) ? ([second, first] as const) : ([first, second] as const)
}

/** How many spots of a grid around the corner could hold a small sticker. */
function roomAt(corner: Corner, { sheet, occupied }: Composition): number {
  const steps = Array.from({ length: 12 }, (_, index) => (index + 0.5) / 12)
  const size = SMALLEST_STICKER * shorterSide(sheet)
  return steps
    .flatMap((x) => steps.map((y) => boxFrom(corner, sheet, { x, y }, size, size, 0)))
    .filter((box) => isFree(box, sheet, occupied)).length
}

function placeCluster(
  corner: Corner,
  recipe: ClusterRecipe,
  earlier: readonly Piece[],
  composition: Composition,
): Piece[] {
  const { sheet, random } = composition
  const occupied = [...composition.occupied, ...earlier.map((piece) => piece.box)]
  const area: Area = { corner, sheet, occupied, random }

  // Dealing from a shuffled deck keeps equal stickers apart.
  const deck = random.shuffle(composition.stickers)
  const stickers: Piece[] = []
  const tapes: Piece[] = []
  for (const [index, range] of recipe.stickers.entries()) {
    const mates = [...tapes, ...stickers].map((piece) => piece.box)
    const box = findSpot(area, mates, {
      size: random.between(...range),
      smallest: SMALLEST_STICKER,
      height: (width) => width,
      fits: tucksUnder,
    })
    if (!box) continue
    stickers.push({ sticker: deck[index % deck.length]!, box })
    if (stickers.length === 1 && random.chance(recipe.tape)) {
      const strip = findSpot(area, [box], {
        size: random.between(...TAPE_LENGTH),
        smallest: SHORTEST_TAPE,
        height: () => TAPE_HEIGHT * shorterSide(sheet),
        fits: comesOutFromUnder,
      })
      if (strip) tapes.push({ sticker: null, box: strip })
    }
  }
  // Tape goes under everything, and the leader over the stickers that gather around it.
  return [...tapes, ...stickers.reverse()]
}

interface Area {
  corner: Corner
  sheet: Sheet
  occupied: readonly Box[]
  random: Random
}

interface Wanted {
  /** Width to start with. It shrinks down to `smallest` until something fits. */
  size: number
  smallest: number
  height: (width: number) => number
  /** Whether it looks right next to another piece of its cluster. */
  fits: (box: Box, mate: Box) => boolean
}

/** Of the free spots it tries, keeps the one that best holds the cluster together. */
function findSpot(area: Area, mates: readonly Box[], wanted: Wanted): Box | null {
  const { corner, sheet, occupied, random } = area
  const unit = shorterSide(sheet)
  const origin: Point = { x: corner[0] * sheet.width, y: corner[1] * sheet.height }
  const magnets = [origin, ...mates]

  for (let size = wanted.size; size >= wanted.smallest; size *= SHRINK) {
    const width = size * unit
    let best: Box | null = null
    let lowestCost = Infinity
    for (let attempt = 0; attempt < TRIES_PER_SIZE; attempt += 1) {
      const spot = { x: random.next(), y: random.next() }
      const rotation = random.between(-MAX_ROTATION, MAX_ROTATION)
      const box = boxFrom(corner, sheet, spot, width, wanted.height(width), rotation)
      const cost = magnets.reduce((total, magnet) => total + distance(box, magnet), 0)
      if (cost >= lowestCost) continue
      if (!isFree(box, sheet, occupied) || !mates.every((mate) => wanted.fits(box, mate))) continue
      best = box
      lowestCost = cost
    }
    if (best) return best
  }
  return null
}

/** `spot` goes from 0, against the corner, to 1, as far as the cluster reaches. */
function boxFrom(
  corner: Corner,
  sheet: Sheet,
  spot: Point,
  width: number,
  height: number,
  rotation: number,
): Box {
  const reach = REACH * shorterSide(sheet)
  const inward = (side: 0 | 1, length: number, offset: number) =>
    side === 0 ? offset : length - offset
  return {
    x: inward(corner[0], sheet.width, width / 2 + spot.x * (reach - width / 2)),
    y: inward(corner[1], sheet.height, height / 2 + spot.y * (reach - height / 2)),
    width,
    height,
    rotation,
  }
}

function isFree(box: Box, sheet: Sheet, occupied: readonly Box[]): boolean {
  if (!isInside(box, sheet, EDGE_MARGIN)) return false
  const withAir = grow(box, CLEARANCE)
  return !occupied.some((other) => overlaps(withAir, other))
}

/** Two pieces may overlap, but only so much that both can still be recognized. */
function tucksUnder(box: Box, mate: Box): boolean {
  const shortestSide = Math.min(box.width, box.height, mate.width, mate.height)
  return penetration(box, mate) <= shortestSide * TUCK
}

function comesOutFromUnder(strip: Box, leader: Box): boolean {
  const covered = coveredLength(strip, leader)
  return overlaps(strip, leader) && covered >= TAPE_COVER[0] && covered <= TAPE_COVER[1]
}

function shorterSide(sheet: Sheet): number {
  return Math.min(sheet.width, sheet.height)
}
