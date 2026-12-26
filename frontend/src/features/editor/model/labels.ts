import type { Keyed } from './draft'

const STICKERS: Record<string, string> = {
  'avion-papel': 'Avión de papel',
  buho: 'Búho',
  camara: 'Cámara',
  chocolate: 'Chocolate caliente',
  colibri: 'Colibrí',
  constelacion: 'Constelación',
  'corazon-flecha': 'Corazón con flecha',
  'corona-flores': 'Corona de flores',
  'estrella-mar': 'Estrella de mar',
  'flor-nochebuena': 'Flor de Nochebuena',
  jengibres: 'Galletas de jengibre',
  lapiz: 'Lápiz',
  muerdago: 'Muérdago',
  pinata: 'Piñata',
  'sello-cera': 'Sello de cera',
  trebol: 'Trébol',
}

/** Name of a sticker for people. Most ids already read well. */
export function stickerLabel(id: string): string {
  const words = id.replaceAll('-', ' ')
  return STICKERS[id] ?? words.charAt(0).toUpperCase() + words.slice(1)
}

export function elementLabel(element: Keyed): string {
  switch (element.type) {
    case 'text':
      return element.text.trim() ? `Texto: ${shorten(element.text)}` : `Texto vacío: ${element.hint ?? ''}`
    case 'sticker':
      return `Sticker: ${stickerLabel(element.sticker)}`
    case 'tape':
      return 'Cinta'
    case 'photo':
      return element.caption ? `Foto: ${element.caption}` : 'Foto'
  }
}

function shorten(text: string): string {
  const line = text.trim().replace(/\s+/g, ' ')
  return line.length > 40 ? `${line.slice(0, 39)}…` : line
}
