import type { Letter } from './letter.generated'

const letters = import.meta.glob<Letter>('../../../../contracts/examples/*.json', {
  eager: true,
  import: 'default',
})
const photos = import.meta.glob<string>('../../../../contracts/examples/photos/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

/** Made-up letters, one for each theme, to work and to test without the API. */
export const exampleLetters: Letter[] = Object.values(letters)

/** Does for the example letters what the photo routes of the API do for the real ones. */
export function examplePhotoUrl(photoId: string): string {
  const url = photos[`../../../../contracts/examples/photos/${photoId}.svg`]
  if (!url) throw new Error(`There is no example photo ${photoId}`)
  return url
}
