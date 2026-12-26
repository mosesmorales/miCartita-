import type { Letter } from '@/shared/contracts'
import windowChairUrl from './assets/window-chair.svg'

const WINDOW_CHAIR_ID = '3f0c9a52-7d14-4b86-9c5e-1a2b6d8e4f70'

/** The letter that /demo shows. The people in it and what they tell are made up. */
export const sampleLetter: Letter = {
  schemaVersion: 1,
  theme: { id: 'flores-prensadas', version: 1 },
  sheetRatio: 2.2,
  elements: [
    {
      type: 'text',
      text: 'Querida abuela Tere:',
      x: 0.5, y: 0.157, width: 0.82, height: 0.05, rotation: 0,
      fontSize: 0.084,
    },
    {
      type: 'text',
      text:
        'Hoy hice tu arroz con leche y casi me quedó igual. Le puse canela de más, ' +
        'como tú cuando crees que nadie te ve.\n\n' +
        'La cocina olió a tu casa toda la tarde. En marzo voy a verte: apártame la silla ' +
        'de la ventana.',
      x: 0.5, y: 0.362, width: 0.82, height: 0.33, rotation: 0,
      fontSize: 0.067,
    },
    {
      type: 'text',
      text: 'Te quiere,\nNico',
      x: 0.7, y: 0.584, width: 0.4, height: 0.094, rotation: 0,
      fontSize: 0.078, align: 'center',
    },
    {
      type: 'photo',
      photoId: WINDOW_CHAIR_ID,
      x: 0.43, y: 0.795, width: 0.56, height: 0.298, rotation: -4,
      caption: 'Mi lugar favorito',
      alt: 'Dibujo de una silla de madera frente a una ventana con cortinas claras.',
    },
    { type: 'tape', x: 0.44, y: 0.65, width: 0.3, height: 0.036, rotation: 3 },
    {
      type: 'sticker', sticker: 'margarita',
      x: 0.16, y: 0.069, width: 0.25, height: 0.114, rotation: -9,
    },
    {
      type: 'sticker', sticker: 'hoja',
      x: 0.86, y: 0.079, width: 0.2, height: 0.091, rotation: 11,
    },
    {
      type: 'sticker', sticker: 'sello-cera',
      x: 0.84, y: 0.912, width: 0.24, height: 0.109, rotation: 7,
    },
    {
      type: 'sticker', sticker: 'margarita',
      x: 0.87, y: 0.752, width: 0.15, height: 0.068, rotation: 12,
    },
  ],
}

/** Without the photo, the words fit in a shorter sheet that a phone shows whole. */
const STARTER_RATIO = 1.75

/** What the demo editor opens with: the same words, waiting to be decorated. */
export const starterLetter: Letter = {
  ...sampleLetter,
  sheetRatio: STARTER_RATIO,
  elements: sampleLetter.elements
    .filter((element) => element.type === 'text')
    .map((element) => ({
      ...element,
      y: element.y * (sampleLetter.sheetRatio / STARTER_RATIO),
      height: element.height * (sampleLetter.sheetRatio / STARTER_RATIO),
    })),
}

/** Does for this letter what the photo routes of the API do for the real ones. */
export function samplePhotoUrl(photoId: string): string {
  if (photoId !== WINDOW_CHAIR_ID) throw new Error(`The sample letter has no photo ${photoId}`)
  return windowChairUrl
}
