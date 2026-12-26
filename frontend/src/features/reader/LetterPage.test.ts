import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exampleLetters, examplePhotoUrl } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'
import LetterPage from './LetterPage.vue'
import { readLetter, unlockLetter, type OpenLetter } from './letters'

vi.mock('./letters')

const theme = getTheme('noche-estrellada', 1)
const open: OpenLetter = {
  state: 'open',
  letter: exampleLetters.find((letter) => letter.theme.id === 'noche-estrellada')!,
  theme,
  photoUrl: examplePhotoUrl,
}

// jsdom does not scroll.
const scrollIntoView = (Element.prototype.scrollIntoView = vi.fn())

enableAutoUnmount(afterEach)

async function visit(slug = 'AbCdEfGhIjKl') {
  const page = mount(LetterPage, { props: { slug }, attachTo: document.body })
  await flushPromises()
  return page
}

beforeEach(() => {
  document.title = 'miCartita'
  vi.mocked(readLetter).mockReset()
  vi.mocked(unlockLetter).mockReset()
  scrollIntoView.mockReset()
})

describe('LetterPage', () => {
  it('says that it is looking for the letter until it comes', async () => {
    let bring!: (letter: OpenLetter) => void
    vi.mocked(readLetter).mockReturnValue(new Promise((resolve) => (bring = resolve)))
    const page = await visit()
    expect(page.get('[role=status]').text()).toBe('Buscando tu carta…')

    bring(open)
    await flushPromises()
    expect(page.get('button').text()).toBe('Toca el sello para abrir la carta')
    expect(document.title).toBe('Una carta para ti')
    expect(document.documentElement.style.backgroundColor).not.toBe('')

    page.unmount()
    expect(document.title).toBe('miCartita')
    expect(document.documentElement.style.backgroundColor).toBe('')
  })

  it.each([
    ['missing', 'No encontramos esta carta'],
    ['offline', 'No hay conexión'],
    ['failed', 'No pudimos traer tu carta'],
  ] as const)('explains a letter that is %s, without links', async (state, title) => {
    vi.mocked(readLetter).mockResolvedValue({ state })
    const page = await visit()

    expect(page.get('h1').text()).toBe(title)
    expect(page.find('a').exists()).toBe(false)
  })

  it('looks again when the connection comes back', async () => {
    vi.mocked(readLetter).mockResolvedValueOnce({ state: 'offline' }).mockResolvedValueOnce(open)
    const page = await visit()

    window.dispatchEvent(new Event('online'))
    await flushPromises()

    expect(page.find('article').exists()).toBe(true)
  })

  it('looks again when it is asked to', async () => {
    vi.mocked(readLetter).mockResolvedValueOnce({ state: 'failed' }).mockResolvedValueOnce(open)
    const page = await visit()

    await page.get('button').trigger('click')
    await flushPromises()

    expect(page.find('article').exists()).toBe(true)
  })

  it('ignores a letter that comes after moving to another one', async () => {
    let bringFirst!: (letter: OpenLetter) => void
    vi.mocked(readLetter)
      .mockReturnValueOnce(new Promise((resolve) => (bringFirst = resolve)))
      .mockResolvedValueOnce({ state: 'missing' })
    const page = await visit()
    await page.setProps({ slug: 'MnOpQrStUvWx' })
    await flushPromises()
    bringFirst(open)
    await flushPromises()

    expect(page.get('h1').text()).toBe('No encontramos esta carta')
  })
})

describe('a letter with a password', () => {
  async function visitLocked(hint = '') {
    vi.mocked(readLetter).mockResolvedValue({ state: 'locked', theme, hint })
    return visit()
  }

  async function tryPassword(page: Awaited<ReturnType<typeof visit>>, password: string) {
    await page.get('input').setValue(password)
    await page.get('form').trigger('submit')
    await flushPromises()
  }

  it('shows the hint only when there is one', async () => {
    expect((await visitLocked('Una fruta')).text()).toContain('Pista: Una fruta')
    expect((await visitLocked()).text()).not.toContain('Pista')
  })

  it('opens the envelope right after the password', async () => {
    const page = await visitLocked()
    vi.mocked(unlockLetter).mockResolvedValue(open)
    await tryPassword(page, 'durazno')

    expect(unlockLetter).toHaveBeenCalledWith('AbCdEfGhIjKl', 'durazno')
    expect(page.get('button').text()).toBe('Saltar')
  })

  it.each([
    [{ state: 'wrong' }, 'Esa no es la clave'],
    [{ state: 'blocked', minutes: 1 }, 'Prueba otra vez en un minuto.'],
    [{ state: 'blocked', minutes: 12 }, 'Prueba otra vez en 12 minutos.'],
    [{ state: 'blocked', minutes: 60 }, 'Prueba otra vez en una hora.'],
    [{ state: 'blocked', minutes: 1439 }, 'Prueba otra vez en 24 horas.'],
    [{ state: 'offline' }, 'No hay conexión'],
    [{ state: 'failed' }, 'No pudimos revisar la clave'],
  ] as const)('explains what went wrong: %o', async (answer, message) => {
    const page = await visitLocked()
    vi.mocked(unlockLetter).mockResolvedValue(answer)
    await tryPassword(page, 'melón')

    expect(page.get('[role=alert]').text()).toContain(message)
    expect(page.get('input').element.value).toBe('melón')
    expect(document.activeElement).toBe(page.get('input').element)
    expect(scrollIntoView).toHaveBeenCalled()
    expect(page.get('button').attributes()).not.toHaveProperty('disabled')
  })
})
