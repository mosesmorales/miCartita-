import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { exampleLetters, examplePhotoUrl } from '@/shared/contracts'
import { getFullestTheme, getLatestThemes, getTheme } from '.'

const THEMES = '../themes'

const versions = readdirSync(THEMES).flatMap((id) =>
  readdirSync(`${THEMES}/${id}`).map((folder) => [id, Number(folder.slice(1))] as const),
)

describe('themes', () => {
  it('finds the version that a letter was made with', () => {
    expect(getTheme('flores-prensadas', 1).theme.name).toBe('Flores prensadas')
  })

  it('says which theme is missing', () => {
    expect(() => getTheme('flores-prensadas', 99)).toThrow('There is no theme flores-prensadas v99')
  })

  it('offers each theme once', () => {
    const ids = getLatestThemes().map((kit) => kit.theme.id)

    expect(ids).toEqual([...new Set(ids)])
  })

  it('gives an older letter the new stickers of its paper', () => {
    const { theme } = getFullestTheme('nochebuena', 1)

    expect(theme.version).toBeGreaterThan(1)
    expect(theme.stickers.length).toBeGreaterThan(getTheme('nochebuena', 1).theme.stickers.length)
  })

  it.each(versions)('%s v%i looks the same with the new stickers', (id, version) => {
    const { theme } = getFullestTheme(id, version)
    const read = (from: number, file: string) => readFileSync(`${THEMES}/${id}/v${from}/${file}`)
    const files = readdirSync(`${THEMES}/${id}/v${version}`, { recursive: true, encoding: 'utf8' })

    for (const file of files.filter((name) => /\.(svg|woff2)$/.test(name))) {
      expect(read(theme.version, file).equals(read(version, file)), file).toBe(true)
    }
  })

  it.each(getLatestThemes().map((kit) => [kit.theme.id, kit.theme] as const))(
    '%s keeps its text and its QR readable',
    (_, { ink, paper, qr }) => {
      const [dots, background] = qr.label ? [qr.label.ink, qr.label.color] : [ink, paper.color]

      expect(contrast(ink, paper.color)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(dots, background)).toBeGreaterThanOrEqual(4.5)
      // Scanners expect dark dots on a light background, never the other way around.
      expect(luminance(dots)).toBeLessThan(luminance(background))
    },
  )
})

describe('example letters', () => {
  it.each(exampleLetters.map((letter) => [letter.theme.id, letter] as const))(
    '%s only uses files that exist',
    (id, letter) => {
      const kit = getTheme(id, letter.theme.version)

      for (const element of letter.elements) {
        if (element.type === 'sticker') expect(kit.stickerUrls).toHaveProperty(element.sticker)
        if (element.type === 'photo') expect(examplePhotoUrl(element.photoId)).toBeTruthy()
      }
    },
  )
})

// Contrast ratio as WCAG 2 defines it.
function contrast(one: string, other: string): number {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

function luminance(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
