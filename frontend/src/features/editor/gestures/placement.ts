import { clamp, LIMITS, type Keyed } from '../model/draft'
import type { Placement, Point } from './transform'

/** The sheet as it is drawn right now, in pixels. */
export interface SheetSize {
  readonly width: number
  readonly height: number
}

export function toPlacement(element: Keyed, sheet: SheetSize): Placement {
  return {
    center: { x: element.x * sheet.width, y: element.y * sheet.height },
    scale: 1,
    rotation: element.rotation,
  }
}

/** The centre always stays on the sheet, so nothing can get lost outside it. */
export function applyPlacement(element: Keyed, placement: Placement, sheet: SheetSize): Keyed {
  return {
    ...scaleElement(element, placement.scale),
    x: clamp(placement.center.x / sheet.width, 0, 1),
    y: clamp(placement.center.y / sheet.height, 0, 1),
    rotation: placement.rotation,
  }
}

/** Grows or shrinks an element with its proportions, inside what the contract allows. */
export function scaleElement(element: Keyed, factor: number): Keyed {
  let min = LIMITS.minWidth / element.width
  let max = Math.min(1 / element.width, 1 / element.height)
  if (element.type === 'text') {
    min = Math.max(min, LIMITS.fontSize.min / element.fontSize)
    max = Math.min(max, LIMITS.fontSize.max / element.fontSize)
  }
  // Something already past a limit may stay there, but not go further.
  const scale = clamp(factor, Math.min(min, 1), Math.max(max, 1))
  const sized = {
    ...element,
    width: element.width * scale,
    height: element.height * scale,
  }
  return sized.type === 'text' ? { ...sized, fontSize: sized.fontSize * scale } : sized
}

export function canStretch(element: Keyed): boolean {
  return element.type === 'text' || element.type === 'tape'
}

/** The side handle: changes only the width and leaves the opposite edge in place. */
export function stretch(element: Keyed, from: Point, to: Point, sheet: SheetSize): Keyed {
  const radians = (element.rotation * Math.PI) / 180
  const axis = { x: Math.cos(radians), y: Math.sin(radians) }
  const pulled = (to.x - from.x) * axis.x + (to.y - from.y) * axis.y

  const min = element.type === 'text' ? element.fontSize * 2 : LIMITS.minWidth
  const width = clamp(element.width + pulled / sheet.width, Math.min(min, 1), 1)
  const shift = ((width - element.width) * sheet.width) / 2
  return {
    ...element,
    width,
    x: clamp(element.x + (shift * axis.x) / sheet.width, 0, 1),
    y: clamp(element.y + (shift * axis.y) / sheet.height, 0, 1),
  }
}
