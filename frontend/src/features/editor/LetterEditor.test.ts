import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Letter } from '@/shared/contracts'

import LetterEditor from './LetterEditor.vue'
import { createDeviceBackup } from './storage/device-backup'
import { StorageError } from './storage/errors'
import { createMemoryStorage } from './storage/memory-storage'
import type { LetterStorage, PublishOptions } from './storage/types'

vi.mock('@/features/qr', () => ({
  letterUrl: (slug: string) => `https://example.com/c/${slug}`,
  ThemedQr: { props: ['kit', 'url'], template: '<p>QR de {{ url }}</p>' },
}))
vi.mock('@/features/reader', () => ({
  LetterReveal: { props: ['letter'], template: '<p>Sobre con {{ letter.elements.length }}</p>' },
}))

const SHEET_WIDTH = 400

const letter: Letter = {
  schemaVersion: 1,
  theme: { id: 'flores-prensadas', version: 1 },
  sheetRatio: 2,
  elements: [
    {
      type: 'text',
      text: 'Querida Ana:',
      x: 0.5,
      y: 0.2,
      width: 0.8,
      height: 0.1,
      rotation: 0,
      fontSize: 0.08,
    },
    { type: 'sticker', sticker: 'hoja', x: 0.5, y: 0.5, width: 0.2, height: 0.1, rotation: 0 },
  ],
}

let editor: VueWrapper | null = null

function createStorage(): LetterStorage {
  const memory = createMemoryStorage({ publicUrl: (slug) => `https://example.com/c/${slug}` })
  const noPhotos = { put: async () => {}, get: async () => null, delete: async () => {} }
  return { ...memory, persistent: true, backup: createDeviceBackup('ana@example.com', localStorage, noPhotos) }
}

async function openEditor(storage: LetterStorage, props: { letterId?: string } = {}) {
  editor = mount(LetterEditor, { props: { storage, ...props }, attachTo: document.body })
  await flushPromises()
  return editor
}

async function openLetter(storage = createStorage()) {
  const { id } = await storage.create(letter)
  const wrapper = await openEditor(storage, { letterId: id })
  const saved = async () => (await storage.load(id)).letter.elements
  return { wrapper, storage, id, saved }
}

/** The name that a screen reader says. */
function nameOf(element: Element): string | undefined {
  const visible = element.cloneNode(true) as Element
  visible.querySelectorAll('[aria-hidden=true]').forEach((part) => part.remove())
  return element.getAttribute('aria-label') ?? visible.textContent?.trim()
}

function button(name: string) {
  const found = editor!.findAll('button').find((item) => nameOf(item.element) === name)
  if (!found) throw new Error(`There is no button "${name}"`)
  return found
}

const press = (name: string) => button(name).trigger('click')

async function key(name: string, options: KeyboardEventInit = {}) {
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }),
  )
  await flushPromises()
}

async function settle() {
  await vi.advanceTimersByTimeAsync(1500)
  await flushPromises()
}

function pointer(type: string, x: number, y: number, options: PointerEventInit = {}) {
  return new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, ...options })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  localStorage.clear()
  // jsdom has no layout, so every element measures as a sheet of 400 by 800.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, SHEET_WIDTH, SHEET_WIDTH * 2),
  )
  Element.prototype.setPointerCapture = () => {}
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
})

afterEach(() => {
  editor?.unmount()
  editor = null
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('writing', () => {
  it('saves a new letter with its first words and says which one it is', async () => {
    const storage = createStorage()
    const wrapper = await openEditor(storage)

    await press('Texto vacío: ¿Para quién es?')
    await wrapper.get('textarea').setValue('Querido Beto:')
    await settle()

    const [[id]] = wrapper.emitted('created') as [[string]]
    expect((await storage.load(id)).letter.elements).toMatchObject([{ text: 'Querido Beto:' }])
    expect(wrapper.get('header [role=status]').text()).toBe('Guardada en tu cuenta')
  })

  it('undoes what was written in one step', async () => {
    const { wrapper } = await openLetter()
    await press('Texto: Querida Ana:')
    await press('Texto: Querida Ana:')
    await wrapper.get('textarea').setValue('Querida Ana: ho')
    await wrapper.get('textarea').setValue('Querida Ana: hola')

    await press('Deshacer')
    expect(wrapper.get('textarea').element.value).toBe('Querida Ana:')
    await press('Rehacer')
    expect(wrapper.get('textarea').element.value).toBe('Querida Ana: hola')
  })
})

describe('decorations', () => {
  it('adds, copies and removes a sticker', async () => {
    const { saved } = await openLetter()

    await press('Stickers')
    await press('Margarita')
    await press('Duplicar')
    await settle()
    expect(await saved()).toMatchObject([
      { type: 'text' },
      { sticker: 'hoja' },
      { sticker: 'margarita' },
      { sticker: 'margarita' },
    ])

    await press('Borrar')
    await settle()
    expect(await saved()).toHaveLength(3)
  })

  it('changes the theme together with its stickers', async () => {
    const { storage, id } = await openLetter()

    await press('Papel')
    await press('Noche estrellada')
    await settle()

    expect((await storage.load(id)).letter).toMatchObject({
      theme: { id: 'noche-estrellada' },
      elements: [{ text: 'Querida Ana:' }, { sticker: 'estrella' }],
    })
  })

  it('offers the new stickers of its paper to an older draft', async () => {
    const { storage, id } = await openLetter()
    const theme = async () => (await storage.load(id)).letter.theme
    await press('Stickers')
    expect(await theme()).toEqual({ id: 'flores-prensadas', version: 1 })

    await press('Magnolia')
    await settle()

    expect(await theme()).toEqual({ id: 'flores-prensadas', version: 3 })
    expect((await storage.load(id)).letter.elements).toMatchObject([
      letter.elements[0]!,
      letter.elements[1]!,
      { sticker: 'magnolia' },
    ])
  })

  it('narrows the papers down to an occasion', async () => {
    const { storage, id, wrapper } = await openLetter()

    await press('Papel')
    await press('Navidad')
    const papers = wrapper.get('[aria-label="Tema"]').findAll('button')
    expect(papers.map((paper) => paper.text())).toEqual(['Dulce Navidad', 'Nochebuena', 'Pino nevado'])

    await press('Nochebuena')
    await settle()
    expect((await storage.load(id)).letter).toMatchObject({ theme: { id: 'nochebuena' } })
  })

  it('decorates on its own and takes it back without touching the rest', async () => {
    const { saved } = await openLetter()
    await press('Decorar')

    await press('Decórala por mí')
    await settle()
    expect((await saved()).length).toBeGreaterThan(2)

    await press('Quitar los adornos automáticos')
    await settle()
    expect(await saved()).toMatchObject(letter.elements)
  })
})

describe('moving things', () => {
  it('drags with the mouse in a single step', async () => {
    const { saved } = await openLetter()
    const { element } = button('Sticker: Hoja')

    element.dispatchEvent(pointer('pointerdown', 200, 400))
    element.dispatchEvent(pointer('pointermove', 220, 400))
    element.dispatchEvent(pointer('pointermove', 240, 480))
    element.dispatchEvent(pointer('pointerup', 240, 480))
    await settle()
    expect((await saved())[1]).toMatchObject({ x: 0.6, y: 0.6 })

    await press('Deshacer')
    await settle()
    expect((await saved())[1]).toMatchObject({ x: 0.5, y: 0.5 })
  })

  it('lets a finger scroll over what is not selected', async () => {
    const { saved } = await openLetter()
    const { element } = button('Sticker: Hoja')
    const swipe = () => {
      element.dispatchEvent(pointer('pointerdown', 200, 400, { pointerType: 'touch' }))
      element.dispatchEvent(pointer('pointermove', 240, 480, { pointerType: 'touch' }))
      element.dispatchEvent(pointer('pointerup', 240, 480, { pointerType: 'touch' }))
    }

    swipe()
    await settle()
    expect((await saved())[1]).toMatchObject({ x: 0.5, y: 0.5 })

    await press('Sticker: Hoja')
    swipe()
    await settle()
    expect((await saved())[1]).toMatchObject({ x: 0.6, y: 0.6 })
  })

  it('grows and turns with two fingers', async () => {
    const { saved } = await openLetter()
    await press('Sticker: Hoja')
    const { element } = button('Sticker: Hoja')
    const touch = { pointerType: 'touch' }

    element.dispatchEvent(pointer('pointerdown', 180, 400, touch))
    element.dispatchEvent(pointer('pointerdown', 220, 400, { ...touch, pointerId: 2 }))
    element.dispatchEvent(pointer('pointermove', 200, 360, touch))
    element.dispatchEvent(pointer('pointermove', 200, 440, { ...touch, pointerId: 2 }))
    element.dispatchEvent(pointer('pointerup', 200, 360, touch))
    element.dispatchEvent(pointer('pointerup', 200, 440, { ...touch, pointerId: 2 }))
    await settle()

    expect((await saved())[1]).toMatchObject({ x: 0.5, y: 0.5, width: 0.4, rotation: 90 })
  })

  it('leaves everything in place when the phone interrupts the gesture', async () => {
    const { wrapper } = await openLetter()
    const { element } = button('Sticker: Hoja')
    const before = wrapper.get('[aria-label="Sticker: Hoja"]').attributes('style')

    element.dispatchEvent(pointer('pointerdown', 200, 400))
    element.dispatchEvent(pointer('pointermove', 240, 480))
    element.dispatchEvent(pointer('pointercancel', 240, 480))
    await flushPromises()

    expect(wrapper.get('[aria-label="Sticker: Hoja"]').attributes('style')).toBe(before)
  })

  it('works with the keyboard', async () => {
    const { saved } = await openLetter()
    await press('Sticker: Hoja')

    await key('ArrowRight', { shiftKey: true })
    await settle()
    expect((await saved())[1]).toMatchObject({ x: 0.55 })

    await key('Delete')
    await settle()
    expect(await saved()).toHaveLength(1)

    await key('z', { ctrlKey: true })
    await settle()
    expect(await saved()).toHaveLength(2)
  })
})

describe('when saving fails', () => {
  it('says that the words are safe, and saves them on the next try', async () => {
    const { wrapper, storage, saved } = await openLetter()
    vi.spyOn(storage, 'save').mockRejectedValueOnce(new StorageError('offline'))

    await press('Texto: Querida Ana:')
    await key('Delete')
    await settle()
    expect(wrapper.get('[role=alert]').text()).toContain('Tus cambios están en este dispositivo')

    await press('Reintentar')
    await settle()
    expect(wrapper.find('[role=alert]').exists()).toBe(false)
    expect(await saved()).toHaveLength(1)
  })

  it('asks which version to keep after editing in two places', async () => {
    const { wrapper, storage, id } = await openLetter()
    const save = vi.spyOn(storage, 'save').mockRejectedValue(new StorageError('offline'))
    await press('Sticker: Hoja')
    await key('Delete')
    await settle()
    wrapper.unmount()
    await flushPromises()
    save.mockRestore()
    await storage.save(id, { ...letter, sheetRatio: 3 })

    const again = await openEditor(storage, { letterId: id })
    expect(again.get('h1').text()).toBe('Hay dos versiones de esta carta')
    await press('La de este dispositivo')
    await settle()

    expect((await storage.load(id)).letter).toMatchObject({ sheetRatio: 2, elements: [{}] })
  })
})

describe('publishing', () => {
  it('asks first, takes a password and shows the QR', async () => {
    const { wrapper, storage, id } = await openLetter()
    const publish = vi.spyOn(storage, 'publish')

    await press('Publicar')
    expect(wrapper.get('dialog').text()).toContain('No hace falta publicarla')
    await wrapper.get('input[type=checkbox]').setValue(true)
    const [password, hint] = wrapper.findAll('dialog input[type=text]')
    await password!.setValue('abc')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('dialog [role=alert]').text()).toContain('4 caracteres o más')
    expect(publish).not.toHaveBeenCalled()

    await password!.setValue('girasol')
    await hint!.setValue('Nuestra flor')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(publish).toHaveBeenCalledWith(id, { password: 'girasol', hint: 'Nuestra flor' })
    const { url } = await storage.load(id)
    expect(wrapper.emitted('published')).toEqual([[url]])
    expect(wrapper.text()).toContain(`QR de ${url}`)
  })

  it('never publishes an empty letter', async () => {
    const wrapper = await openEditor(createStorage())

    await press('Publicar')

    expect(wrapper.get('dialog').text()).toContain('Tu carta está vacía')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('keeps the letter open when publishing fails', async () => {
    const { wrapper, storage } = await openLetter()
    vi.spyOn(storage, 'publish').mockRejectedValueOnce(new StorageError('offline'))

    await press('Publicar')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('dialog [role=alert]').text()).toContain('no se publicó')
    expect(wrapper.emitted('published')).toBeUndefined()
  })

  it('shows the QR when an earlier try did arrive', async () => {
    const { wrapper, storage, id } = await openLetter()
    await storage.publish(id, {})

    await press('Publicar')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.text()).toContain('Tu carta está lista')
  })
})

describe('editing a published letter', () => {
  async function openPublished(options: PublishOptions = {}) {
    const storage = createStorage()
    const { id } = await storage.create(letter)
    const { url } = await storage.publish(id, options)
    const wrapper = await openEditor(storage, { letterId: id })
    return { wrapper, storage, id, url }
  }

  async function reopen() {
    await press('Volver a editarla')
    await press('Editar la carta')
    await flushPromises()
  }

  async function publishChanges(wrapper: VueWrapper) {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }

  it('goes back to the sheet after a warning, and publishes at the same address', async () => {
    const { wrapper, storage, id, url } = await openPublished()

    await press('Volver a editarla')
    expect(wrapper.get('dialog').text()).toContain('nadie más puede abrirla')
    await press('Dejarla publicada')
    expect((await storage.load(id)).status).toBe('published')

    await reopen()
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(await storage.load(id)).toMatchObject({ status: 'draft', letter: { theme: letter.theme } })
    await press('Sticker: Hoja')
    await key('Delete')

    await press('Publicar')
    expect(wrapper.get('dialog').text()).toContain('¿Publicar los cambios?')
    await publishChanges(wrapper)

    expect(wrapper.text()).toContain(`QR de ${url}`)
    expect(await storage.load(id)).toMatchObject({ status: 'published', url, letter: { elements: [{}] } })
    expect((await storage.load(id)).letter.elements).toHaveLength(1)
  })

  describe('that another device published while this one had a change on its way', () => {
    const other: Letter = { ...letter, sheetRatio: 3 }

    async function openPublishedElsewhere() {
      const { wrapper, storage, id } = await openLetter()
      await press('Sticker: Hoja')
      await key('Delete')
      await storage.save(id, other)
      await storage.publish(id, {})
      await settle()
      expect(wrapper.text()).toContain('Tu carta está lista')
      await reopen()
      expect(wrapper.get('h1').text()).toBe('Hay dos versiones de esta carta')
      return { wrapper, storage, id }
    }

    it.each([
      ['leaving', (wrapper: VueWrapper) => wrapper.unmount()],
      ['coming back to the tab', () => document.dispatchEvent(new Event('visibilitychange'))],
    ])('replaces nothing by itself when %s', async (_, act) => {
      const { wrapper, storage, id } = await openPublishedElsewhere()

      act(wrapper)
      await settle()

      expect((await storage.load(id)).letter).toEqual(other)
    })

    it.each([
      ['La de este dispositivo', { sheetRatio: 2, elements: [{}] }],
      ['La que se guardó después', other],
    ])('keeps the one that its author chooses: %s', async (choice, expected) => {
      const { wrapper, storage, id } = await openPublishedElsewhere()

      await press(choice)
      await settle()
      wrapper.unmount()
      await settle()

      expect((await storage.load(id)).letter).toMatchObject(expected)
    })
  })

  it('stays published when it could not go back to draft', async () => {
    const { wrapper, storage } = await openPublished()
    vi.spyOn(storage, 'reopen').mockRejectedValueOnce(new StorageError('offline'))

    await reopen()

    expect(wrapper.get('dialog [role=alert]').text()).toContain('No hay conexión')
    expect(wrapper.text()).toContain('Tu carta está lista')
  })

  it.each([
    ['keeps its password', async () => {}, {}],
    [
      'takes another password',
      async (wrapper: VueWrapper) => {
        await press('Poner otra')
        await wrapper.get('dialog input[type=text]').setValue('margarita')
      },
      { password: 'margarita', hint: '' },
    ],
    [
      'loses its password only on purpose',
      (wrapper: VueWrapper) => wrapper.get('input[type=checkbox]').setValue(false),
      { removePassword: true },
    ],
  ])('%s', async (_, choose, expected) => {
    const { wrapper, storage, id } = await openPublished({ password: 'girasol' })
    const publish = vi.spyOn(storage, 'publish')
    await reopen()

    await press('Publicar')
    expect(wrapper.get('dialog').text()).toContain('Sigue con la clave que ya tenía')
    await choose(wrapper)
    await publishChanges(wrapper)

    expect(publish).toHaveBeenCalledWith(id, expected)
  })
})

describe('test mode', () => {
  it('starts from the letter it is given and never says that it was saved', async () => {
    const storage = createMemoryStorage({ publicUrl: () => 'https://example.com/demo' })
    editor = mount(LetterEditor, {
      props: { storage, initialLetter: letter },
      slots: { notice: '<p>Nada se guarda</p>' },
      attachTo: document.body,
    })
    await flushPromises()

    await press('Sticker: Hoja')
    await key('ArrowRight')
    await settle()

    expect(editor.text()).toContain('Nada se guarda')
    expect(editor.text()).not.toContain('Guardada')
    expect(localStorage).toHaveLength(0)
  })

  it('publishes the letter it was given, even untouched', async () => {
    const storage = createMemoryStorage({ publicUrl: () => 'https://example.com/demo' })
    editor = mount(LetterEditor, { props: { storage, initialLetter: letter } })
    await flushPromises()

    await press('Publicar')
    await editor.get('form').trigger('submit')
    await flushPromises()

    expect(editor.text()).toContain('QR de https://example.com/demo')
  })

  it('shows the same letter in the preview', async () => {
    const { wrapper } = await openLetter()

    await press('Vista previa')

    expect(wrapper.get('dialog').text()).toContain('Sobre con 2')
  })
})
