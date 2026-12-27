import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/api'
import { createLayout } from './layout'
import { type FinishedQr, makeQr } from './make-qr'
import QrPage from './QrPage.vue'
import { QrRuleError } from './rules'
import { LINK } from './testing'

vi.mock('./make-qr')
vi.mock('@/shared/api', () => ({ api: { GET: vi.fn() } }))

const letter = {
  status: 'published',
  slug: 'AbCdEfGhIjKl',
  theme: { id: 'papel-kraft', version: 1 },
  excerpt: 'Querida persona inventada',
}
const finished = (url: string, phrase = ''): FinishedQr => ({
  png: new Blob(['png']),
  svg: new Blob(['svg']),
  layout: createLayout(url, phrase !== ''),
  decorated: true,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(makeQr).mockReset().mockImplementation(async (_, url, phrase) => finished(url, phrase))
  // jsdom does not have these two.
  URL.createObjectURL = vi.fn(() => 'blob:made-up')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => void vi.useRealTimers())

function answer(status: number, body: unknown) {
  const response = status < 400 ? { data: body } : { error: body }
  vi.mocked(api.GET).mockResolvedValue(response as Awaited<ReturnType<typeof api.GET>>)
}
async function open(status: number, body: unknown): Promise<VueWrapper> {
  answer(status, body)
  const page = mount(QrPage, { props: { id: '5b0f6f7e-3c1d-4e2a-9a51-0d6c2f1b7a10' } })
  await settle()
  return page
}
async function settle() {
  await vi.dynamicImportSettled()
  await flushPromises()
}
const button = (page: VueWrapper, name: string) => page.findAll('button').find((one) => one.text() === name)!
const phrasesDrawn = () => vi.mocked(makeQr).mock.calls.map(([, , phrase]) => phrase)

describe('QR page', () => {
  it('draws the card of a published letter with the theme it was made with', async () => {
    const page = await open(200, letter)

    const [kit, url, phrase] = vi.mocked(makeQr).mock.lastCall!
    expect([kit.theme.id, url, phrase]).toEqual(['papel-kraft', LINK, 'Ábreme con tu cámara'])
    expect(page.get('img').attributes('alt')).toBe('QR con el tema Papel kraft')
    expect(page.text()).toContain('Mide 6 × 7 cm, con el código de 3.6')
  })

  it('downloads each format once the QR can be read', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const page = await open(200, letter)

    await button(page, 'Descargar en PNG').trigger('click')
    await button(page, 'Descargar en SVG').trigger('click')

    expect(click.mock.contexts.map((link) => (link as HTMLAnchorElement).download)).toEqual([
      'micartita-tarjetita.png',
      'micartita-tarjetita.svg',
    ])
  })

  it('does not let you download or print a QR that cannot be read', async () => {
    vi.mocked(makeQr).mockRejectedValue(new QrRuleError('El QR no se pudo leer.'))

    const page = await open(200, letter)

    expect(page.get('[role=alert]').text()).toBe('El QR no se pudo leer.')
    for (const name of ['Descargar en PNG', 'Descargar en SVG', 'Imprimir']) {
      expect(button(page, name).attributes('disabled')).toBeDefined()
    }
  })

  it('draws the phrase again after a pause, and waits for it to download', async () => {
    const page = await open(200, letter)

    await page.get('input[type=text]').setValue('Un abra')
    await page.get('input[type=text]').setValue('Un abrazo')
    expect(button(page, 'Descargar en PNG').attributes('disabled')).toBeDefined()
    vi.advanceTimersByTime(400)
    await settle()

    expect(phrasesDrawn()).toEqual(['Ábreme con tu cámara', 'Un abrazo'])
    expect(button(page, 'Descargar en PNG').attributes('disabled')).toBeUndefined()
  })

  it('can give only the QR, without the phrase', async () => {
    const page = await open(200, letter)

    await page.get('input[value=qr]').setValue()
    await settle()

    expect(phrasesDrawn().at(-1)).toBe('')
    expect(page.find('input[type=text]').exists()).toBe(false)
  })

  it('says when it had to use less decoration', async () => {
    vi.mocked(makeQr).mockResolvedValue({ ...finished(LINK), decorated: false })

    expect((await open(200, letter)).text()).toContain('usamos una versión más sencilla')
  })

  it('sends you to sign in and back', async () => {
    const page = await open(401, { code: 'not_signed_in', detail: 'Inicia sesión.', problems: [] })

    expect(page.get('a').attributes('href')).toBe(
      '/entrar?next=%2Fmis-cartas%2F5b0f6f7e-3c1d-4e2a-9a51-0d6c2f1b7a10%2Fqr',
    )
  })

  it.each([null, letter.slug])('explains why a draft has no QR (slug: %s)', async (slug) => {
    const page = await open(200, { ...letter, status: 'draft', slug })

    expect(page.text()).toContain('todavía es un borrador')
    expect(makeQr).not.toHaveBeenCalled()
  })

  it('says what the API answers when there is no letter, and can try again', async () => {
    const page = await open(404, { code: 'not_found', detail: 'No encontramos esa carta.', problems: [] })
    expect(page.text()).toContain('No encontramos esa carta.')

    answer(200, letter)
    await button(page, 'Intentar de nuevo').trigger('click')
    await settle()

    expect(page.get('h1').text()).toBe('El QR de tu carta')
  })
})
