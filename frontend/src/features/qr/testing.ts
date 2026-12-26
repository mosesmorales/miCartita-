import { Resvg } from '@resvg/resvg-js'
import { vi } from 'vitest'
import type { Theme } from '@/shared/contracts'
import { getLatestThemes } from '@/shared/themes'
import type { ThemeArt } from './theme-art'

export const LINK = 'https://micartita.vercel.app/c/AbCdEfGhIjKl'

const drawings = import.meta.glob<string>('../../../../themes/*/v*/*/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})

/** What loadThemeArt() downloads in the browser, for every theme. */
export const themeArts: ThemeArt[] = getLatestThemes().map(({ theme }) => {
  const read = (file: string) => drawings[`../../../../themes/${theme.id}/v${theme.version}/${file}`]!
  return {
    theme,
    stickers: Object.fromEntries(theme.stickers.map((id) => [id, read(`stickers/${id}.svg`)])),
    texture: read(`textures/${theme.paper.texture}`),
    tape: read(`tapes/${theme.tape}.svg`),
  }
})

export function changeTheme(art: ThemeArt, changes: Partial<Theme>): ThemeArt {
  return { ...art, theme: { ...art.theme, ...changes } }
}

/** jsdom does not load images, and qr-code-styling waits for the one in the center to know its size. */
export function stubImages(): void {
  class LoadedImage {
    width = 200
    height = 200
    onload?: () => void
    set src(_: string) {
      queueMicrotask(() => this.onload?.())
    }
  }
  vi.stubGlobal('Image', LoadedImage)
}

/** Draws an SVG as wide as asked, on white paper unless it says transparent. */
export function rasterize(svg: string, width: number, background: 'white' | 'transparent' = 'white') {
  const image = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    background: background === 'white' ? '#FFFFFF' : undefined,
    font: { loadSystemFonts: false },
  }).render()
  return { data: new Uint8ClampedArray(image.pixels), width: image.width, height: image.height, png: image.asPng() }
}
