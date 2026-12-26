import type { Theme } from '@/shared/contracts'

/** A sticker around the QR. Lengths are in modules of the QR; x and y are its center. */
export interface Placement {
  sticker: string
  x: number
  y: number
  size: number
  rotation: number
}

export interface Strip {
  x: number
  y: number
  length: number
  width: number
  rotation: number
}

export interface Composition {
  stickers: Placement[]
  tape: Strip | null
}

interface Recipe {
  /** `sticker` is a position in theme.stickers. `out` is how far its center is from the corner, away from the QR. */
  corners: {
    corner: [horizontal: 'left' | 'right', vertical: 'top' | 'bottom']
    sticker: number
    out: [x: number, y: number]
    size: number
    rotation: number
  }[]
  tape?: Omit<Strip, 'x'>
}

// Painted in this order, so the last one is on top. None of them reaches the clean margin of the QR.
const recipes: Record<Theme['qr']['frame'], Recipe> = {
  'borde-rasgado': {
    corners: [
      { corner: ['left', 'bottom'], sticker: 1, out: [-5.2, 3.5], size: 13.5, rotation: 62 },
      { corner: ['left', 'bottom'], sticker: 1, out: [3.6, -4.8], size: 12, rotation: -36 },
      { corner: ['left', 'bottom'], sticker: 0, out: [3.4, 3.4], size: 10.4, rotation: 12 },
      { corner: ['right', 'top'], sticker: 1, out: [-3.6, 3.5], size: 10.8, rotation: 240 },
      { corner: ['right', 'top'], sticker: 1, out: [3.5, -2.7], size: 8.6, rotation: 142 },
      { corner: ['right', 'top'], sticker: 0, out: [2.7, 3.1], size: 8.3, rotation: -15 },
    ],
  },
  'borde-perforado': {
    corners: [
      { corner: ['right', 'bottom'], sticker: 1, out: [2.4, 2.9], size: 10.6, rotation: 4 },
    ],
    tape: { y: -4.8, length: 18, width: 3.9, rotation: -3 },
  },
  'borde-redondeado': {
    corners: [
      { corner: ['right', 'top'], sticker: 1, out: [3.8, 3.8], size: 8.4, rotation: 10 },
      { corner: ['right', 'top'], sticker: 1, out: [3.1, -4.4], size: 2.8, rotation: -8 },
      { corner: ['left', 'bottom'], sticker: 1, out: [3.5, 3.5], size: 6.6, rotation: -14 },
      { corner: ['left', 'bottom'], sticker: 1, out: [-3.6, 3.1], size: 2.8, rotation: 20 },
    ],
  },
}

/** Where the decoration goes around a clean area that starts at 0, 0. */
export function compose(theme: Theme, width: number, height: number): Composition {
  const { corners, tape } = recipes[theme.qr.frame]
  return {
    stickers: corners.map(({ corner: [horizontal, vertical], sticker, out, size, rotation }) => ({
      sticker: theme.stickers[sticker % theme.stickers.length]!,
      x: horizontal === 'left' ? -out[0] : width + out[0],
      y: vertical === 'top' ? -out[1] : height + out[1],
      size,
      rotation,
    })),
    tape: tape ? { x: width / 2, ...tape } : null,
  }
}
