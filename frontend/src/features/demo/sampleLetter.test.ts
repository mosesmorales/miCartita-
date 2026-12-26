import { expect, it } from 'vitest'
import { getTheme } from '@/shared/themes'
import { sampleLetter, samplePhotoUrl, starterLetter } from './sampleLetter'

it('only uses stickers that its theme has', () => {
  const { stickerUrls } = getTheme(sampleLetter.theme.id, sampleLetter.theme.version)

  for (const element of sampleLetter.elements) {
    if (element.type === 'sticker') expect(stickerUrls).toHaveProperty(element.sticker)
  }
})

it('has an address for each of its photos, and for no other', () => {
  for (const element of sampleLetter.elements) {
    if (element.type === 'photo') expect(samplePhotoUrl(element.photoId)).toMatch(/svg/)
  }
  expect(() => samplePhotoUrl('00000000-0000-0000-0000-000000000000')).toThrow('has no photo')
})

it('starts the demo with the same words, all inside a shorter sheet', () => {
  const words = ({ elements }: typeof sampleLetter) =>
    elements.flatMap((element) => (element.type === 'text' ? [element.text] : []))

  expect(starterLetter.elements).toHaveLength(words(sampleLetter).length)
  expect(words(starterLetter)).toEqual(words(sampleLetter))
  for (const { y, height } of starterLetter.elements) expect(y + height / 2).toBeLessThan(1)
})
