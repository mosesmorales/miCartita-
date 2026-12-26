import { beforeEach, expect, it, vi } from 'vitest'
import { getTheme } from '@/shared/themes'
import { drawQr } from './draw-qr'
import { makeQr } from './make-qr'
import { readQr } from './read-qr'
import { loadThemeArt } from './theme-art'
import { LINK, themeArts } from './testing'

// jsdom has no canvas. The drawings themselves are tested in readable-qr.test.ts.
vi.mock('./draw-qr')
vi.mock('./read-qr')
vi.mock('./theme-art')
vi.mock('./paint', () => ({
  paintSvg: async () => ({ width: 1464 }),
  readPixels: () => null,
  toPng: async () => new Blob([new Uint8Array(40)]),
}))

const kit = getTheme('flores-prensadas', 1)
const kindsDrawn = () => vi.mocked(drawQr).mock.calls.map(([design]) => design.options.dotsOptions?.type)

beforeEach(() => {
  vi.mocked(drawQr).mockReset().mockResolvedValue('<svg/>')
  vi.mocked(readQr).mockReset()
  vi.mocked(loadThemeArt).mockResolvedValue(themeArts.find((art) => art.theme.id === kit.theme.id)!)
})

it('returns the decorated QR when jsQR reads its link', async () => {
  vi.mocked(readQr).mockReturnValue(LINK)

  const qr = await makeQr(kit, LINK)

  expect(qr.decorated).toBe(true)
  expect(kindsDrawn()).toEqual(['dots'])
})

it('uses the version with less decoration when the other one cannot be read', async () => {
  vi.mocked(readQr).mockReturnValueOnce(LINK).mockReturnValueOnce(null).mockReturnValue(LINK)

  const qr = await makeQr(kit, LINK)

  expect(qr.decorated).toBe(false)
  expect(kindsDrawn()).toEqual(['dots', 'square'])
})

it('gives no QR at all when it reads another link', async () => {
  vi.mocked(readQr).mockReturnValue('https://micartita.vercel.app/c/otra')

  await expect(makeQr(kit, LINK)).rejects.toThrow('El QR no se pudo leer')
})
