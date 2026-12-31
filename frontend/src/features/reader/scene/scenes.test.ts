import { describe, expect, it } from 'vitest'
import { getLatestThemes } from '@/shared/themes'
import { sceneOf } from './scenes'

const kits = getLatestThemes()

describe('sceneOf', () => {
  it.each(kits)('only invites stickers that $theme.id has', ({ theme, stickerUrls }) => {
    const { visitor } = sceneOf(theme)

    if (visitor) expect(stickerUrls).toHaveProperty(visitor.sticker)
  })

  it('has something for a theme that it does not know, with its colors', () => {
    const theme = { ...kits[0]!.theme, id: 'nuevo', accent: '#123456' }

    expect(sceneOf(theme).burst.colors).toContain('#123456')
    expect(sceneOf(theme).visitor).toBeUndefined()
  })
})
