import type { CSSProperties } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import { paletteOf } from './palette'

/** The variables that the envelope and its seal are painted with. --desk, --glow and --ink are for
 * what surrounds them. */
export function envelopeColors({ theme, textureUrl, stickerUrls }: ThemeKit): CSSProperties {
  const palette = paletteOf(theme)
  const [first, second = first] = Object.values(stickerUrls)
  return {
    '--desk': palette.desk,
    '--glow': palette.glow,
    '--ink': palette.ink,
    '--envelope': palette.envelope,
    '--envelope-shade': palette.envelopeShade,
    '--liner': palette.liner,
    '--wax': palette.wax,
    '--wax-light': palette.waxLight,
    '--wax-shade': palette.waxShade,
    '--texture': `url("${textureUrl}")`,
    '--pattern': `url("${first}"), url("${second}")`,
  }
}
