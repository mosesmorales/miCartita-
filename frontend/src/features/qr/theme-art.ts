import type { Theme } from '@/shared/contracts'
import type { ThemeKit } from '@/shared/themes'

/** The drawings of a theme that the QR uses, as SVG source, so that they can live inside its own SVG. */
export interface ThemeArt {
  theme: Theme
  /** By sticker id. */
  stickers: Record<string, string>
  texture: string
  tape: string
}

export async function loadThemeArt(kit: ThemeKit): Promise<ThemeArt> {
  const [texture, tape, ...stickers] = await Promise.all(
    [kit.textureUrl, kit.tapeUrl, ...Object.values(kit.stickerUrls)].map(download),
  )
  return {
    theme: kit.theme,
    stickers: Object.fromEntries(Object.keys(kit.stickerUrls).map((id, i) => [id, stickers[i]!])),
    texture: texture!,
    tape: tape!,
  }
}

async function download(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`The file ${url} answered ${response.status}`)
  return response.text()
}
