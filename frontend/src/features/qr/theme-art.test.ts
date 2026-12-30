import { afterEach, describe, expect, it, vi } from 'vitest'
import { getLatestThemes } from '@/shared/themes'
import { loadThemeArt } from './theme-art'

afterEach(() => vi.unstubAllGlobals())

describe('loadThemeArt', () => {
  it('leaves out the stickers that the QR does not show', async () => {
    const download = vi.fn(async (url: string) => new Response(url))
    vi.stubGlobal('fetch', download)
    const kit = getLatestThemes()[0]!
    const { stickers, qr } = kit.theme

    const art = await loadThemeArt(kit)

    expect(art.stickers[qr.center]).toBe(kit.stickerUrls[qr.center])
    expect(art.stickers[stickers[1]!]).toBe(kit.stickerUrls[stickers[1]!])
    expect(download.mock.calls.length).toBeLessThan(6)
  })
})
