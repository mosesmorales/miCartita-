import type { Theme } from '@/shared/contracts'

/** A theme together with the address of each of its files. */
export interface ThemeKit {
  theme: Theme
  textureUrl: string
  tapeUrl: string
  fontUrl: string
  /** By sticker id, in the order of theme.stickers. */
  stickerUrls: Record<string, string>
}

// Everything here is only addresses. The browser downloads a file when something shows it.
const themes = import.meta.glob<Theme>('../../../../themes/*/v*/theme.json', {
  eager: true,
  import: 'default',
})
const files = import.meta.glob<string>(
  ['../../../../themes/*/v*/*/*.svg', '../../../../themes/*/v*/font.woff2'],
  { eager: true, query: '?url&no-inline', import: 'default' },
)

const kits = Object.entries(themes).map(([path, theme]) => toKit(path, theme))
registerFonts()

/** The exact version that a letter was made with. */
export function getTheme(id: string, version: number): ThemeKit {
  const kit = kits.find(({ theme }) => theme.id === id && theme.version === version)
  if (!kit) throw new Error(`There is no theme ${id} v${version}`)
  return kit
}

/**
 * The newest version that looks the same and only brings more stickers. A draft can move to it and
 * nothing on its sheet changes. A sticker that is drawn again needs another id, and so do the
 * texture and the tape.
 */
export function getFullestTheme(id: string, version: number): ThemeKit {
  const start = getTheme(id, version)
  return kits
    .filter(({ theme }) => theme.version > version && onlyAddsStickers(start.theme, theme))
    .reduce((best, kit) => (kit.theme.version > best.theme.version ? kit : best), start)
}

function onlyAddsStickers(from: Theme, to: Theme): boolean {
  const look = (theme: Theme) => JSON.stringify({ ...theme, version: 0, stickers: [] })
  const stickers: readonly string[] = to.stickers
  return look(from) === look(to) && from.stickers.every((id) => stickers.includes(id))
}

/** The newest version of every theme: the ones to choose from for a new letter. */
export function getLatestThemes(): ThemeKit[] {
  const latest = new Map<string, ThemeKit>()
  for (const kit of kits) {
    const known = latest.get(kit.theme.id)
    if (!known || known.theme.version < kit.theme.version) latest.set(kit.theme.id, kit)
  }
  return [...latest.values()]
}

function toKit(path: string, theme: Theme): ThemeKit {
  const folder = path.replace(/theme\.json$/, '')
  const url = (file: string) => {
    const address = files[folder + file]
    if (!address) throw new Error(`The theme ${theme.id} v${theme.version} needs the file ${file}`)
    return address
  }
  return {
    theme,
    textureUrl: url(`textures/${theme.paper.texture}`),
    tapeUrl: url(`tapes/${theme.tape}.svg`),
    fontUrl: url('font.woff2'),
    stickerUrls: Object.fromEntries(theme.stickers.map((id) => [id, url(`stickers/${id}.svg`)])),
  }
}

/** Makes `font-family: theme.font` work. Each font downloads when some text first uses it. */
function registerFonts() {
  if (typeof FontFace === 'undefined') return // jsdom has no fonts
  for (const { theme, fontUrl } of kits) {
    document.fonts.add(new FontFace(theme.font, `url("${fontUrl}")`, { display: 'swap' }))
  }
}
