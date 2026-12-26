import type { Theme } from '@/shared/contracts'

/** Colors of what surrounds the letter. Everything comes from the theme, so a new one just works. */
export interface Palette {
  desk: string
  /** Light that falls on the desk. */
  glow: string
  /** Text on the desk. */
  ink: string
  envelope: string
  /** Shadows and edges of the envelope. */
  envelopeShade: string
  liner: string
  wax: string
  waxLight: string
  waxShade: string
}

export function paletteOf({ paper, ink, accent }: Theme): Palette {
  const wax = {
    wax: accent,
    waxLight: mix(accent, '#FFFFFF', 0.32),
    waxShade: mix(accent, '#000000', 0.38),
  }
  const light = luminance(paper.color)
  if (light < 0.18) {
    // Dark paper: the envelope has to stand out from an even darker desk.
    return {
      desk: mix(paper.color, '#000000', 0.42),
      glow: mix(paper.color, '#FFFFFF', 0.06),
      ink,
      envelope: mix(paper.color, '#FFFFFF', 0.13),
      envelopeShade: mix(paper.color, '#000000', 0.35),
      liner: mix(paper.color, '#000000', 0.2),
      ...wax,
    }
  }
  // White paper asks for a tinted desk. Brown paper looks better on a pale one.
  const desk = light > 0.75 ? mix(paper.color, accent, 0.22) : mix(paper.color, '#FFFFFF', 0.72)
  return {
    desk,
    glow: mix(desk, '#FFFFFF', 0.45),
    ink,
    envelope: paper.color,
    envelopeShade: mix(paper.color, ink, 0.45),
    liner: mix(accent, paper.color, 0.12),
    ...wax,
  }
}

/** `amount` of `other` over `color`, from 0 to 1. */
export function mix(color: string, other: string, amount: number): string {
  const channels = toChannels(other)
  const mixed = toChannels(color).map((channel, index) =>
    Math.round(channel + (channels[index]! - channel) * amount),
  )
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/** From 0, black, to 1, white, as WCAG 2 defines it. */
export function luminance(color: string): number {
  const [red, green, blue] = toChannels(color).map((channel) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

function toChannels(color: string): number[] {
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
}
