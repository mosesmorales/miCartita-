import type { Theme } from '@/shared/contracts'
import type { ThemeKit } from '@/shared/themes'

import { compose } from './frame/composition'

/** The drawings of a theme that the QR uses, as SVG source, so that they can live inside its own SVG. */
export interface ThemeArt {
  theme: Theme
  /** By sticker id. Only the ones that the QR shows. */
  stickers: Record<string, string>
  texture: string
  tape: string
}

export async function loadThemeArt(kit: ThemeKit): Promise<ThemeArt> {
  const { theme } = kit
  const around = compose(theme, 0, 0).stickers.map(({ sticker }) => sticker)
  const ids = [...new Set([theme.qr.center, ...around])]
  const [texture, tape, ...stickers] = await Promise.all(
    [kit.textureUrl, kit.tapeUrl, ...ids.map((id) => kit.stickerUrls[id]!)].map(download),
  )
  return {
    theme,
    stickers: Object.fromEntries(ids.map((id, i) => [id, stickers[i]!])),
    texture: texture!,
    tape: tape!,
  }
}

async function download(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`The file ${url} answered ${response.status}`)
  return response.text()
}
