import { describe, expect, it } from 'vitest'
import { getLatestThemes } from '@/shared/themes'
import { luminance, mix, paletteOf } from './palette'

describe('mix', () => {
  it('goes from one color to the other', () => {
    expect(mix('#000000', '#FFFFFF', 0)).toBe('#000000')
    expect(mix('#000000', '#FF8000', 0.5)).toBe('#804000')
    expect(mix('#102030', '#FFFFFF', 1)).toBe('#ffffff')
  })
})

describe('paletteOf', () => {
  it.each(getLatestThemes().map(({ theme }) => [theme.id, theme] as const))(
    'keeps the words readable around a letter of %s',
    (_, theme) => {
      const { ink, desk, envelope } = paletteOf(theme)

      // The buttons use the same two colors the other way around.
      expect(contrast(ink, desk)).toBeGreaterThanOrEqual(4.5)
      // The password is written on a piece of the envelope.
      expect(contrast(ink, envelope)).toBeGreaterThanOrEqual(4.5)
    },
  )
})

function contrast(one: string, other: string): number {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}
