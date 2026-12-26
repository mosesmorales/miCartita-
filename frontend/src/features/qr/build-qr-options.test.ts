import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildQrOptions } from './build-qr-options'
import { letterUrl, publicUrl } from './links'
import {
  checkCenterSize,
  checkErrorCorrection,
  checkPrintSize,
  checkQuietZone,
  contrast,
} from './rules'
import { changeTheme, LINK, themeArts } from './testing'

const [flowers, night, kraft] = ['flores-prensadas', 'noche-estrellada', 'papel-kraft'].map(
  (id) => themeArts.find((art) => art.theme.id === id)!,
) as [(typeof themeArts)[0], (typeof themeArts)[0], (typeof themeArts)[0]]

afterEach(() => void vi.unstubAllEnvs())

describe('buildQrOptions', () => {
  it('takes shapes and colors from the theme', () => {
    const { options } = buildQrOptions(flowers, LINK)

    expect(options.dotsOptions).toEqual({ type: 'dots', color: '#4A2C2A' })
    expect(options.cornersSquareOptions).toEqual({ type: 'extra-rounded', color: '#4A2C2A' })
    expect(options.backgroundOptions).toEqual({ color: '#FBF3E4' })
    expect(decodeURIComponent(options.image!)).toContain(flowers.stickers.margarita)
  })

  it('puts a dark QR on the light label of a dark theme', () => {
    const { options } = buildQrOptions(night, LINK)

    expect(options.dotsOptions?.color).toBe(night.theme.qr.label?.ink)
    expect(options.backgroundOptions?.color).toBe(night.theme.qr.label?.color)
  })

  it('makes the example of plan.md 37 dots wide, and more than 3 cm on paper', () => {
    const { options, layout } = buildQrOptions(kraft, LINK)

    expect(LINK).toHaveLength(43)
    expect(options.qrOptions).toMatchObject({ typeNumber: 5, errorCorrectionLevel: 'H' })
    expect(layout.modules).toBe(37)
    expect(layout.printMm.code).toBeGreaterThan(30)
  })

  it('leaves the center empty in the version with less decoration', () => {
    const { options } = buildQrOptions(flowers, LINK, { decorated: false })

    expect(options.image).toBeUndefined()
    expect(options.dotsOptions?.type).toBe('square')
  })

  it('always gives the same for the same letter', () => {
    const [one, other] = [buildQrOptions(flowers, LINK), buildQrOptions(flowers, LINK)]

    expect(one.options).toEqual(other.options)
    expect(one.layout).toEqual(other.layout)
  })
})

describe('rules of the QR', () => {
  it('measures contrast like plan.md', () => {
    const { ink, accent, paper } = flowers.theme

    expect(contrast(ink, paper.color)).toBeCloseTo(11.3, 1)
    expect(contrast(accent, paper.color)).toBeCloseTo(4.4, 1)
  })

  it('rejects dots with little contrast', () => {
    const theme = changeTheme(flowers, { ink: flowers.theme.accent })

    expect(() => buildQrOptions(theme, LINK)).toThrow(
      'El color #B5543F sobre #FBF3E4 tiene un contraste de 4.4:1. El QR necesita 4.5:1 o más.',
    )
  })

  it('rejects a light QR on dark paper', () => {
    const theme = changeTheme(night, { qr: { ...night.theme.qr, label: null } })

    expect(() => buildQrOptions(theme, LINK)).toThrow('Si el papel del tema es oscuro, ponle una etiqueta clara.')
  })

  it.each([
    ['less error correction', () => checkErrorCorrection('Q'), 'Debe ser H'],
    ['a large center sticker', () => checkCenterSize(0.4), 'Debe medir 0.3 o menos'],
    ['a narrow margin', () => checkQuietZone(3), 'Debe ser de 4 o más'],
    ['a small print', () => checkPrintSize(29.9, 37), 'mediría 2.9 cm por lado. Debe medir 3 cm o más'],
    ['dots too small to print', () => checkPrintSize(30, 41), 'El enlace es demasiado largo'],
  ])('rejects %s', (_, check, message) => {
    expect(check).toThrow(message)
  })

  it('rejects a link that makes the QR too dense', () => {
    expect(() => buildQrOptions(flowers, publicUrl(`/c/${'a'.repeat(60)}`))).toThrow('demasiado largo')
    expect(() => buildQrOptions(flowers, publicUrl(`/c/${'a'.repeat(200)}`))).toThrow('demasiado largo')
  })

  it('rejects links of other sites', () => {
    for (const link of [`${window.location.origin}/c/a`, 'https://micartita.vercel.app.example.com/c/a']) {
      expect(() => buildQrOptions(flowers, link)).toThrow('solo puede llevar enlaces de https://micartita.vercel.app')
    }
  })
})

describe('letterUrl', () => {
  it('uses the production address, not the one of the page', () => {
    expect(window.location.origin).not.toBe('https://micartita.vercel.app')
    expect(letterUrl('AbCdEfGhIjKl')).toBe(LINK)
  })

  it.each([
    ['', 'Falta la dirección de producción'],
    ['http://localhost:5173', 'debe ser como https://micartita.vercel.app'],
    ['https://micartita.vercel.app/', 'debe ser como https://micartita.vercel.app'],
    ['https://micartita-git-qr-moises.vercel.app', 'apunta a una vista previa'],
    ['https://micartita-a1b2c3d4e-moises.vercel.app', 'apunta a una vista previa'],
  ])('rejects "%s" as the production address', (address, message) => {
    vi.stubEnv('VITE_PUBLIC_BASE_URL', address)

    expect(() => letterUrl('AbCdEfGhIjKl')).toThrow(message)
  })
})
