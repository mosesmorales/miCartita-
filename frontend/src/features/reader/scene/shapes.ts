import { mix } from '@/shared/envelope'

/** Drawings of what floats around a letter, each on a square of 40 x 40. */
const drawings = {
  petal: (color) =>
    gradient(mix(color, '#FFFFFF', 0.5), color) +
    '<path d="M20 38C9 31 4 20 8 10C10 5 15 3 19 6Q20 7 21 6C25 3 30 5 32 10C36 20 31 31 20 38Z" fill="url(#g)"/>' +
    `<path d="M20 35C19 26 19 18 20 11" stroke="${mix(color, '#000000', 0.18)}" stroke-width=".8" fill="none" opacity=".5"/>`,

  leaf: (color) =>
    gradient(mix(color, '#FFFFFF', 0.28), color) +
    '<path d="M20 2C31 11 32 26 20 38C8 26 9 11 20 2Z" fill="url(#g)"/>' +
    `<path d="M20 6V37M20 16L26 12M20 16L14 12M20 24L27 19M20 24L13 19" stroke="${mix(color, '#000000', 0.25)}" fill="none" opacity=".6"/>`,

  heart: (color) =>
    gradient(mix(color, '#FFFFFF', 0.3), color) +
    '<path d="M20 37C7 27 2 19 3 12C4 4 15 2 20 10C25 2 36 4 37 12C38 19 33 27 20 37Z" fill="url(#g)"/>' +
    '<path d="M8 13C8 9 11 7 14 8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".6"/>',

  star: (color) =>
    gradient(mix(color, '#FFFFFF', 0.45), color) +
    '<path d="M20 3L25 14.5L37.5 15.7L28 24L30.8 36.3L20 29.8L9.2 36.3L12 24L2.5 15.7L15 14.5Z" fill="url(#g)" stroke="url(#g)" stroke-width="2.5" stroke-linejoin="round"/>',

  sparkle: (color) =>
    glow(color, 0.5) +
    '<circle cx="20" cy="20" r="13" fill="url(#g)"/>' +
    `<path d="M20 1C21 14 26 19 39 20C26 21 21 26 20 39C19 26 14 21 1 20C14 19 19 14 20 1Z" fill="${mix(color, '#FFFFFF', 0.4)}"/>`,

  flake: (color) =>
    `<g stroke="${color}" stroke-width="2" stroke-linecap="round" fill="none">${[0, 60, 120]
      .map((turn) => `<path transform="rotate(${turn} 20 20)" d="M20 3V37M15 6L20 11L25 6M15 34L20 29L25 34"/>`)
      .join('')}</g>`,

  /** Out of focus: snow, dust, embers. */
  dot: (color) => glow(color, 1) + '<circle cx="20" cy="20" r="19" fill="url(#g)"/>',

  /** A light far out of focus, with its rim. */
  bokeh: (color) =>
    `<circle cx="20" cy="20" r="18" fill="${color}" opacity=".34"/>` +
    `<circle cx="20" cy="20" r="17.5" fill="none" stroke="${mix(color, '#FFFFFF', 0.4)}" opacity=".5"/>`,

  bubble: (color) =>
    `<circle cx="20" cy="20" r="17" fill="${color}" opacity=".16"/>` +
    `<circle cx="20" cy="20" r="17" fill="none" stroke="${color}" stroke-width="1.6" opacity=".7"/>` +
    '<path d="M9 17C10 12 13 9 18 8" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<circle cx="27" cy="29" r="1.8" fill="#FFFFFF"/>',

  strip: (color) =>
    gradient(mix(color, '#FFFFFF', 0.25), color) +
    '<rect x="11" y="4" width="18" height="32" rx="1.5" fill="url(#g)"/>',

  disc: (color) =>
    gradient(mix(color, '#FFFFFF', 0.25), color) + '<circle cx="20" cy="20" r="13" fill="url(#g)"/>',

  curl: (color) =>
    `<path d="M12 3C26 7 26 13 16 16C7 19 9 25 20 26C31 27 31 34 22 38" stroke="${color}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,

  paw: (color) =>
    `<g fill="${color}"><path d="M20 19C27 19 33 26 33 31C33 36 28 37 20 35C12 37 7 36 7 31C7 26 13 19 20 19Z"/>` +
    '<ellipse cx="6.5" cy="18" rx="3.8" ry="5" transform="rotate(-24 6.5 18)"/><ellipse cx="33.5" cy="18" rx="3.8" ry="5" transform="rotate(24 33.5 18)"/>' +
    '<ellipse cx="14.5" cy="9" rx="4" ry="5.6" transform="rotate(-8 14.5 9)"/><ellipse cx="25.5" cy="9" rx="4" ry="5.6" transform="rotate(8 25.5 9)"/></g>',

  bean: (color) =>
    gradient(mix(color, '#FFFFFF', 0.25), color) +
    '<ellipse cx="20" cy="20" rx="12" ry="17" transform="rotate(20 20 20)" fill="url(#g)"/>' +
    `<path d="M25 5C15 14 27 23 15 35" stroke="${mix(color, '#000000', 0.45)}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,

  cloud: (color) =>
    gradient('#FFFFFF', color) +
    '<path d="M9 30C3 30 1 22 7 20C6 13 14 10 18 14C22 7 33 10 32 18C39 18 40 30 32 30Z" fill="url(#g)"/>',

  /** A slice of lemon, or of any fruit like it. */
  slice: (color) =>
    `<circle cx="20" cy="20" r="18" fill="${color}"/><circle cx="20" cy="20" r="15.5" fill="#FFFDF3"/>` +
    `<g fill="${mix(color, '#FFFFFF', 0.25)}">${[0, 60, 120, 180, 240, 300]
      .map((turn) => `<path transform="rotate(${turn} 20 20)" d="M20 18L14.5 8Q20 4 25.5 8Z"/>`)
      .join('')}</g>`,

  /** A bit of broken wax. */
  crumb: (color) =>
    gradient(mix(color, '#FFFFFF', 0.3), mix(color, '#000000', 0.2)) +
    '<path d="M8 12L22 5L34 14L31 29L17 35L6 25Z" fill="url(#g)" stroke="url(#g)" stroke-width="4" stroke-linejoin="round"/>',
} satisfies Record<string, (color: string) => string>

export type Shape = keyof typeof drawings

/** For background-image. The browser reads each one once, however many times it is shown. */
export function drawingOf(shape: Shape, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${drawings[shape](color)}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

function gradient(from: string, to: string): string {
  return `<linearGradient id="g" x2=".4" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
}

function glow(color: string, opacity: number): string {
  return (
    `<radialGradient id="g"><stop stop-color="${color}" stop-opacity="${opacity}"/>` +
    `<stop offset=".45" stop-color="${color}" stop-opacity="${opacity * 0.8}"/>` +
    `<stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
  )
}
