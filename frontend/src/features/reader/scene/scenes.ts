import type { Theme } from '@/shared/contracts'
import { luminance, mix } from '@/shared/envelope'
import type { Flurry } from './motes'

/**
 * roll: each part unfolds under the one above. accordion: all of them stretch at once. window: one
 * goes up and the rest go down. scroll: it is rolled up, like a parchment.
 */
export type Opening = 'roll' | 'accordion' | 'window' | 'scroll'

/** How the envelope comes to the desk. */
export type Arrival = 'drop' | 'slide' | 'float'

export interface Light {
  kind: 'leaves' | 'window' | 'bokeh' | 'stars' | 'candle' | 'water' | 'disco'
  colors: string[]
}

/** A sticker of the theme that comes to see the envelope. */
export interface Visitor {
  sticker: string
  /** land: it comes to rest on the envelope. cross: it flies by. rise: it goes up. walk: footprints. sail: along the bottom. */
  path: 'land' | 'cross' | 'rise' | 'walk' | 'sail'
}

/** Everything that moves around a letter. */
export interface Scene {
  opening: Opening
  arrival: Arrival
  light: Light
  /** What floats while the envelope waits. */
  air?: Flurry
  /** What jumps out of the envelope when it opens. */
  burst: Flurry
  visitor?: Visitor
}

const scenes: Record<string, Scene> = {
  'flores-prensadas': {
    opening: 'roll',
    arrival: 'float',
    light: { kind: 'leaves', colors: ['#6B3A2C'] },
    air: { shapes: ['petal'], colors: ['#FFFFFF', '#FFF4E2', '#E08A74'], size: [0.8, 1.6], motion: 'fall' },
    burst: { shapes: ['petal', 'petal', 'leaf'], colors: ['#FFFFFF', '#F2B8A6', '#D9694F', '#8FA36B'], size: [0.9, 1.9], motion: 'fall' },
  },
  'papel-kraft': {
    opening: 'accordion',
    arrival: 'slide',
    light: { kind: 'window', colors: ['#FFFFFF'] },
    burst: { shapes: ['strip', 'disc', 'strip'], colors: ['#B23A2B', '#2F5D8C', '#FFFDF6', '#CDAE82'], size: [0.6, 1.3], motion: 'fall' },
    visitor: { sticker: 'avion-papel', path: 'cross' },
  },
  'noche-estrellada': {
    opening: 'window',
    arrival: 'float',
    light: { kind: 'stars', colors: ['#F4E9C9'] },
    air: { shapes: ['sparkle'], colors: ['#F4E9C9', '#E3B95B', '#BFD0FF'], size: [0.5, 1.4], motion: 'twinkle' },
    burst: { shapes: ['star', 'sparkle', 'sparkle'], colors: ['#E3B95B', '#F4E9C9', '#FFFFFF'], size: [0.7, 1.7], motion: 'rise' },
  },
  nochebuena: {
    opening: 'window',
    arrival: 'drop',
    light: { kind: 'bokeh', colors: ['#E2A13A', '#D9483B', '#5E9A62'] },
    air: { shapes: ['sparkle'], colors: ['#D99A2B', '#C93A2C'], size: [0.5, 1.1], motion: 'twinkle' },
    burst: { shapes: ['leaf', 'disc', 'star'], colors: ['#B8312F', '#2F6B46', '#DDA53A'], size: [0.8, 1.7], motion: 'fall' },
  },
  'navidad-dulce': {
    opening: 'roll',
    arrival: 'drop',
    light: { kind: 'bokeh', colors: ['#FFFFFF', '#E8707C'] },
    air: { shapes: ['dot'], colors: ['#FFFFFF'], size: [0.4, 1.1], motion: 'fall' },
    burst: { shapes: ['heart', 'disc', 'star'], colors: ['#C93A45', '#FFFFFF', '#F39AA4', '#8CC7A1'], size: [0.7, 1.6], motion: 'fall' },
  },
  'pino-nevado': {
    opening: 'accordion',
    arrival: 'float',
    light: { kind: 'bokeh', colors: ['#F3D48A', '#6FA58A'] },
    air: { shapes: ['dot', 'dot', 'flake'], colors: ['#FFFFFF', '#E6F2EC'], size: [0.35, 1.15], motion: 'fall' },
    burst: { shapes: ['flake', 'dot', 'flake'], colors: ['#FFFFFF', '#DCEFE6'], size: [0.8, 1.9], motion: 'fall' },
  },
  'papel-picado': {
    opening: 'accordion',
    arrival: 'drop',
    light: { kind: 'window', colors: ['#FFFFFF'] },
    air: { shapes: ['strip', 'disc', 'curl'], colors: ['#B8286F', '#F2A93B', '#2BA6A0', '#6C4BC1'], size: [0.5, 1.05], motion: 'fall' },
    burst: { shapes: ['strip', 'disc', 'curl', 'strip'], colors: ['#B8286F', '#F2A93B', '#2BA6A0', '#6C4BC1', '#EE5A52'], size: [0.6, 1.5], motion: 'fall' },
    visitor: { sticker: 'globos', path: 'rise' },
  },
  'vino-rosas': {
    opening: 'roll',
    arrival: 'float',
    light: { kind: 'candle', colors: ['#C2453F'] },
    air: { shapes: ['petal'], colors: ['#C22C45', '#8E1B33', '#E5747F'], size: [0.8, 1.7], motion: 'fall' },
    burst: { shapes: ['heart', 'heart', 'petal'], colors: ['#E5747F', '#C22C45', '#FCD5CF'], size: [0.8, 1.9], motion: 'rise' },
  },
  jardin: {
    opening: 'window',
    arrival: 'float',
    light: { kind: 'leaves', colors: ['#2F5A3A'] },
    air: { shapes: ['dot'], colors: ['#FFF6C9', '#FFFFFF'], size: [0.35, 0.9], motion: 'rise' },
    burst: { shapes: ['petal', 'leaf', 'petal'], colors: ['#F2B632', '#7FAE62', '#D86A8A', '#8E7CC3'], size: [0.9, 1.8], motion: 'fall' },
    visitor: { sticker: 'mariposa', path: 'land' },
  },
  mar: {
    opening: 'scroll',
    arrival: 'float',
    light: { kind: 'water', colors: ['#FFFFFF'] },
    air: { shapes: ['bubble'], colors: ['#4E9DB5', '#7FBFD0'], size: [0.5, 1.7], motion: 'rise' },
    burst: { shapes: ['bubble', 'bubble', 'dot'], colors: ['#4E9DB5', '#9AD0DE', '#FFFFFF'], size: [0.7, 2.1], motion: 'rise' },
    visitor: { sticker: 'barquito', path: 'sail' },
  },
  patitas: {
    opening: 'roll',
    arrival: 'slide',
    light: { kind: 'window', colors: ['#FFFFFF'] },
    burst: { shapes: ['paw', 'heart', 'paw'], colors: ['#8C66C2', '#D36A8B', '#B99AE0'], size: [0.9, 1.8], motion: 'fall' },
    visitor: { sticker: 'huella', path: 'walk' },
  },

  'hora-del-cafe': {
    opening: 'roll',
    arrival: 'slide',
    light: { kind: 'window', colors: ['#FFF6DE'] },
    air: { shapes: ['dot'], colors: ['#FFFFFF'], size: [1.2, 3.2], motion: 'rise' },
    burst: { shapes: ['bean', 'bean', 'dot'], colors: ['#6B3F26', '#8C5A36', '#F6E7CE'], size: [0.8, 1.5], motion: 'fall' },
  },
  nubes: {
    opening: 'window',
    arrival: 'float',
    light: { kind: 'bokeh', colors: ['#FFFFFF', '#FFE3C2'] },
    air: { shapes: ['cloud'], colors: ['#E3EDFB', '#F8E6F0'], size: [2.6, 6.5], motion: 'drift' },
    burst: { shapes: ['star', 'cloud', 'heart'], colors: ['#F6C667', '#F3A6B8', '#9CC4EE'], size: [0.9, 2], motion: 'rise' },
  },
  ofrenda: {
    opening: 'window',
    arrival: 'float',
    light: { kind: 'candle', colors: ['#E07A1F'] },
    air: { shapes: ['petal'], colors: ['#F08A1D', '#F7B32B', '#D9560F'], size: [0.7, 1.5], motion: 'fall' },
    burst: { shapes: ['petal', 'petal', 'sparkle'], colors: ['#F08A1D', '#F7B32B', '#D9560F', '#E0457B'], size: [0.8, 1.7], motion: 'fall' },
  },
  otono: {
    opening: 'roll',
    arrival: 'float',
    light: { kind: 'leaves', colors: ['#6B3513'] },
    air: { shapes: ['leaf'], colors: ['#C9601E', '#E0A030', '#8E3B1B'], size: [1, 2], motion: 'fall' },
    burst: { shapes: ['leaf'], colors: ['#C9601E', '#E0A030', '#8E3B1B', '#7D7B35'], size: [1, 2.1], motion: 'fall' },
  },
  pasaporte: {
    opening: 'accordion',
    arrival: 'slide',
    light: { kind: 'window', colors: ['#FFFFFF'] },
    air: { shapes: ['cloud'], colors: ['#DCEFEA'], size: [2.4, 5.5], motion: 'drift' },
    burst: { shapes: ['strip', 'disc', 'star'], colors: ['#D9533B', '#2C6E7F', '#F0B541', '#FFFFFF'], size: [0.6, 1.4], motion: 'fall' },
    visitor: { sticker: 'avion-papel', path: 'cross' },
  },
  retro: {
    opening: 'accordion',
    arrival: 'drop',
    light: { kind: 'disco', colors: ['#FFFFFF', '#FFC46B', '#F27AB8'] },
    air: { shapes: ['sparkle'], colors: ['#FFFFFF', '#F2801E', '#D9318C'], size: [0.6, 1.5], motion: 'twinkle' },
    burst: { shapes: ['disc', 'star', 'strip'], colors: ['#F2801E', '#D9318C', '#1FA3A0', '#FFD166'], size: [0.7, 1.6], motion: 'fall' },
  },
  sakura: {
    opening: 'scroll',
    arrival: 'float',
    light: { kind: 'leaves', colors: ['#A34E6B'] },
    air: { shapes: ['petal'], colors: ['#FFFFFF', '#F9C6D6', '#F09AB8'], size: [0.7, 1.4], motion: 'fall' },
    burst: { shapes: ['petal'], colors: ['#FFFFFF', '#F9C6D6', '#EE86AA'], size: [0.8, 1.7], motion: 'fall' },
  },
  'si-acepto': {
    opening: 'window',
    arrival: 'float',
    light: { kind: 'bokeh', colors: ['#E8C97A', '#FFFFFF'] },
    air: { shapes: ['petal', 'dot'], colors: ['#FFFFFF', '#F3E3C0'], size: [0.6, 1.4], motion: 'fall' },
    burst: { shapes: ['petal', 'leaf', 'heart'], colors: ['#FFFFFF', '#A9BC98', '#D8B45C'], size: [0.8, 1.7], motion: 'fall' },
  },
  talavera: {
    opening: 'accordion',
    arrival: 'drop',
    light: { kind: 'window', colors: ['#FFFFFF'] },
    air: { shapes: ['petal'], colors: ['#2B59B5', '#F2B632'], size: [0.6, 1.2], motion: 'fall' },
    burst: { shapes: ['petal', 'leaf', 'disc'], colors: ['#1F4AA8', '#F2B632', '#6E93D6', '#D9693A'], size: [0.8, 1.7], motion: 'fall' },
  },
  'tutti-frutti': {
    opening: 'roll',
    arrival: 'drop',
    light: { kind: 'water', colors: ['#FFFFFF'] },
    air: { shapes: ['bubble'], colors: ['#F0A52B', '#8CC152'], size: [0.4, 1.3], motion: 'rise' },
    burst: { shapes: ['slice', 'slice', 'leaf'], colors: ['#F7C82E', '#F28C28', '#8CC152', '#E8505B'], size: [1, 2.1], motion: 'fall' },
  },
}

export function sceneOf(theme: Theme): Scene {
  return scenes[theme.id] ?? plainScene(theme)
}

/** For a theme that is not in the list: its own colors, and nothing that depends on its stickers. */
function plainScene({ paper, accent }: Theme): Scene {
  const isDark = luminance(paper.color) < 0.18
  const colors = [accent, mix(accent, '#FFFFFF', 0.5), isDark ? '#FFFFFF' : mix(accent, '#000000', 0.2)]
  return {
    opening: 'roll',
    arrival: 'float',
    light: isDark ? { kind: 'bokeh', colors } : { kind: 'window', colors: ['#FFFFFF'] },
    air: { shapes: ['sparkle'], colors, size: [0.5, 1.2], motion: 'twinkle' },
    burst: { shapes: ['heart', 'star', 'disc'], colors, size: [0.7, 1.6], motion: 'fall' },
  }
}
