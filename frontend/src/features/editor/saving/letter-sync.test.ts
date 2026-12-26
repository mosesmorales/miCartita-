import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getTheme } from '@/shared/themes'
import { addElement, createDraft, toDraft, toLetter, type Draft } from '../model/draft'
import { createDeviceBackup, NEW_LETTER, type PhotoShelf } from '../storage/device-backup'
import { StorageError } from '../storage/errors'
import { createMemoryStorage } from '../storage/memory-storage'
import type { LetterStorage } from '../storage/types'
import type { SaveState } from './autosave'
import { createLetterSync, type OpenedLetter } from './letter-sync'

const blank = createDraft(getTheme('flores-prensadas', 1))

function write(text: string, draft: Draft = blank): Draft {
  const [first, ...rest] = draft.elements
  return { ...draft, elements: [{ ...first!, type: 'text', text, fontSize: 0.06 }, ...rest] }
}

function withPhoto(photoId: string, draft: Draft): Draft {
  return addElement(draft, {
    key: 'photo',
    type: 'photo',
    photoId,
    x: 0.5,
    y: 0.5,
    width: 0.4,
    height: 0.3,
    rotation: 0,
  })
}

function createShelf(): PhotoShelf & { readonly size: number } {
  const photos = new Map<string, Blob>()
  return {
    put: async (id, photo) => void photos.set(id, photo),
    get: async (id) => photos.get(id) ?? null,
    delete: async (id) => void photos.delete(id),
    get size() {
      return photos.size
    },
  }
}

/** A storage that works like the API, on a device that keeps its copies between visits. */
function createDevice() {
  const shelf = createShelf()
  const memory = createMemoryStorage({ publicUrl: (slug) => `https://example.com/c/${slug}` })
  const storage: LetterStorage = { ...memory, persistent: true, backup: createDeviceBackup('ana@example.com', localStorage, shelf) }
  return { storage, shelf }
}

function visit(storage: LetterStorage) {
  const states: SaveState[] = []
  const onCreated = vi.fn<(id: string) => void>()
  const sync = createLetterSync({ storage, onState: (state) => states.push(state), onCreated })
  return { sync, onCreated, last: () => states.at(-1) }
}

function letterOf(opened: OpenedLetter) {
  if (opened.kind !== 'draft') throw new Error(`Expected a draft, got ${opened.kind}`)
  return opened.letter
}

const settle = () => vi.advanceTimersByTimeAsync(1500)
const offline = () => Promise.reject(new StorageError('offline'))

describe('letter sync', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not create a letter until there is something in it', async () => {
    const { storage } = createDevice()
    const create = vi.spyOn(storage, 'create')
    const { sync, onCreated, last } = visit(storage)

    expect(await sync.open(null)).toEqual({ kind: 'blank' })
    sync.change(blank)
    await settle()
    expect(create).not.toHaveBeenCalled()

    sync.change(write('Hola'))
    await settle()
    sync.change(write('Hola, Lucía'))
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(last()?.status).toBe('saved')
    const { letter } = await storage.load(onCreated.mock.calls[0]![0])
    expect(letter.elements).toMatchObject([{ text: 'Hola, Lucía' }])
  })

  it('forgets words that were deleted before they were saved', async () => {
    const { storage } = createDevice()
    const create = vi.spyOn(storage, 'create')
    const { sync, last } = visit(storage)
    await sync.open(null)

    sync.change(write('H'))
    sync.change(blank)
    await settle()

    expect(create).not.toHaveBeenCalled()
    expect(last()?.status).toBe('saved')
    expect(localStorage).toHaveLength(0)
  })

  it('leaves no copy on the device once everything is saved', async () => {
    const { storage } = createDevice()
    const { sync } = visit(storage)

    await sync.open(null)
    sync.change(write('Hola'))
    expect(localStorage).toHaveLength(1)
    await settle()

    expect(localStorage).toHaveLength(0)
  })

  it('brings back a new letter that was written without a connection', async () => {
    const { storage } = createDevice()
    vi.spyOn(storage, 'create').mockImplementationOnce(offline)
    const first = visit(storage)
    await first.sync.open(null)
    first.sync.change(write('Sin señal'))
    await settle()
    expect(first.last()).toMatchObject({ status: 'failed', error: { kind: 'offline' } })
    expect(first.sync.isAtRisk()).toBe(false)

    const opened = await visit(storage).sync.open(null)

    expect(opened).toMatchObject({ kind: 'draft', restored: true })
    expect(letterOf(opened).elements).toMatchObject([{ text: 'Sin señal' }])
  })

  it('opens an existing letter from the device when the API does not answer', async () => {
    const { storage } = createDevice()
    const { id } = await storage.create(toLetter(write('Guardada')))
    vi.spyOn(storage, 'save').mockImplementation(offline)
    const first = visit(storage)
    await first.sync.open(id)
    first.sync.change(write('Editada'))
    await settle()

    vi.spyOn(storage, 'load').mockImplementationOnce(offline)
    const opened = await visit(storage).sync.open(id)

    expect(opened).toMatchObject({ kind: 'draft', restored: true })
    expect(letterOf(opened).elements).toMatchObject([{ text: 'Editada' }])
  })

  it('asks which one to keep when it also changed somewhere else', async () => {
    const { storage } = createDevice()
    const { id } = await storage.create(toLetter(write('Original')))
    const save = vi.spyOn(storage, 'save').mockImplementation(offline)
    const phone = visit(storage)
    await phone.sync.open(id)
    phone.sync.change(write('Desde el celular'))
    await settle()
    save.mockRestore()
    await storage.save(id, toLetter(write('Desde la laptop')))

    const opened = await visit(storage).sync.open(id)

    expect(opened).toMatchObject({
      kind: 'conflict',
      onDevice: { elements: [{ text: 'Desde el celular' }] },
      saved: { elements: [{ text: 'Desde la laptop' }] },
    })
    if (opened.kind === 'conflict') opened.discardDevice()
    expect(await visit(storage).sync.open(id)).toMatchObject({ kind: 'draft', restored: false })
  })

  it('does not ask when the save arrived but its answer was lost', async () => {
    const { storage } = createDevice()
    const { id } = await storage.create(toLetter(write('Original')))
    const realSave = storage.save
    vi.spyOn(storage, 'save').mockImplementation(async (...args) => {
      await realSave(...args)
      return offline()
    })
    const first = visit(storage)
    await first.sync.open(id)
    first.sync.change(write('Llegó'))
    await settle()

    expect(await visit(storage).sync.open(id)).toMatchObject({ kind: 'draft', restored: false })
  })

  it('uploads each photo once and saves the letter with its real id', async () => {
    const { storage, shelf } = createDevice()
    const upload = vi.spyOn(storage, 'uploadPhoto')
    const { sync, onCreated } = visit(storage)
    await sync.open(null)

    const photoId = sync.addPhoto(new Blob(['made-up'], { type: 'image/webp' }))
    expect(sync.photoUrl(photoId)).toBe('blob:x')
    const draft = withPhoto(photoId, write('Con foto'))
    sync.change(draft)
    await settle()
    sync.change(withPhoto(photoId, write('Con foto y más texto')))
    await settle()

    expect(upload).toHaveBeenCalledTimes(1)
    const { letter } = await storage.load(onCreated.mock.calls[0]![0])
    const uploaded = await upload.mock.results[0]!.value
    expect(letter.elements.at(-1)).toMatchObject({ type: 'photo', photoId: uploaded })
    expect(sync.photoUrl(photoId)).toBe('blob:x')
    expect(shelf.size).toBe(0)
  })

  it('saves the words even if a photo fails, and brings the photo back later', async () => {
    const { storage } = createDevice()
    const { id } = await storage.create(toLetter(write('Original')))
    vi.spyOn(storage, 'uploadPhoto').mockImplementationOnce(offline)
    const first = visit(storage)
    await first.sync.open(id)
    const photoId = first.sync.addPhoto(new Blob(['made-up'], { type: 'image/webp' }))
    first.sync.change(withPhoto(photoId, write('Con foto')))
    await settle()

    expect(first.last()?.status).toBe('failed')
    expect((await storage.load(id)).letter.elements).toMatchObject([{ text: 'Con foto' }])

    const second = visit(storage)
    const letter = letterOf(await second.sync.open(id))
    expect(letter.elements).toMatchObject([{ text: 'Con foto' }, { type: 'photo' }])
    second.sync.change(toDraft(letter))
    await settle()
    expect((await storage.load(id)).letter.elements).toHaveLength(2)
  })

  it('publishes what is on the screen, not what was saved last', async () => {
    const { storage } = createDevice()
    const { sync, onCreated } = visit(storage)
    await sync.open(null)
    sync.change(write('Anterior'))

    const published = await sync.publish(write('Recién escrita'), {})

    expect(published.url).toBe(`https://example.com/c/${published.slug}`)
    const stored = await storage.load(onCreated.mock.calls[0]![0])
    expect(stored).toMatchObject({
      status: 'published',
      letter: { elements: [{ text: 'Recién escrita' }] },
    })
  })

  it('does not publish while something could not be saved', async () => {
    const { storage } = createDevice()
    vi.spyOn(storage, 'create').mockImplementation(offline)
    const publish = vi.spyOn(storage, 'publish')
    const { sync } = visit(storage)
    await sync.open(null)

    await expect(sync.publish(write('Hola'), {})).rejects.toMatchObject({ kind: 'offline' })
    expect(publish).not.toHaveBeenCalled()
  })

  it('sends what is pending when the editor closes', async () => {
    const { storage } = createDevice()
    const create = vi.spyOn(storage, 'create')
    const { sync, onCreated } = visit(storage)
    await sync.open(null)
    sync.change(write('Adiós'))

    await sync.close()

    expect(create).toHaveBeenCalledTimes(1)
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('warns before closing only when the device keeps no copy', async () => {
    const { storage } = createDevice()
    const { sync } = visit({ ...storage, backup: undefined })
    await sync.open(null)
    sync.change(write('Hola'))
    expect(sync.isAtRisk()).toBe(true)
    await settle()
    expect(sync.isAtRisk()).toBe(false)
  })

  it('writes nothing on the device in the test mode', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const { sync } = visit(createMemoryStorage({ publicUrl: () => 'https://example.com/demo' }))
    await sync.open(null)
    const photoId = sync.addPhoto(new Blob(['made-up'], { type: 'image/webp' }))
    sync.change(withPhoto(photoId, write('Solo prueba')))
    await settle()

    expect(setItem).not.toHaveBeenCalled()
    expect(localStorage.getItem(`micartita:draft:ana@example.com:${NEW_LETTER}`)).toBeNull()
  })
})
