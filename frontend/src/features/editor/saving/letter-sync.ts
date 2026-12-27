import type { Letter } from '@/shared/contracts'
import { isEmptyDraft, toLetter, type Draft } from '../model/draft'
import { NEW_LETTER, type Backup } from '../storage/device-backup'
import { StorageError, toStorageError } from '../storage/errors'
import type { LetterStorage, PublishedLetter, PublishOptions, StoredLetter } from '../storage/types'
import { createAutosave, type SaveState } from './autosave'

export type OpenedLetter =
  | { readonly kind: 'blank' }
  | {
      readonly kind: 'draft'
      readonly letter: Letter
      /** It has changes from this device that the storage doesn't know yet. */
      readonly restored: boolean
    }
  /** It changed on this device and somewhere else too. Only the author can choose. */
  | {
      readonly kind: 'conflict'
      readonly onDevice: Letter
      readonly saved: Letter
      readonly discardDevice: () => void
    }
  | { readonly kind: 'published'; readonly stored: StoredLetter }

export interface LetterSyncOptions {
  storage: LetterStorage
  onState: (state: SaveState) => void
  /** The letter got its id. It happens with the first words, not when the editor opens. */
  onCreated: (id: string) => void
}

export interface LetterSync {
  open: (id: string | null) => Promise<OpenedLetter>
  change: (draft: Draft) => void
  /** Makes the photo available at once and uploads it with the next save. */
  addPhoto: (photo: Blob) => string
  photoUrl: (photoId: string) => string | undefined
  /** Saves this draft and freezes it, so what was on the screen is what gets published. */
  publish: (draft: Draft, options: PublishOptions) => Promise<PublishedLetter>
  /** How it was published before going back to draft. Null if it never was. */
  lastPublication: () => { readonly hasPassword: boolean } | null
  retry: () => void
  /** Whether closing the page now would lose something. */
  isAtRisk: () => boolean
  /** Sends what is pending and lets go of everything. */
  close: () => Promise<void>
}

/** Takes a draft from the editor to the storage, with its photos and a copy on this device. */
export function createLetterSync(options: LetterSyncOptions): LetterSync {
  const { storage, onCreated } = options
  const { backup } = storage

  let letterId: string | null = null
  let updatedAt: string | null = null
  /** The last answer of the storage about this letter. */
  let known: StoredLetter | null = null
  let latest: Draft | null = null
  let saved = true
  let backedUp = true
  let closed = false

  /** Photos added on this device, by the id they have in the draft. */
  const localPhotos = new Map<string, { readonly blob: Blob; readonly url: string }>()
  /** From the id in the draft to the one that the storage gave. */
  const uploadedPhotos = new Map<string, string>()
  /** Photos with a copy on this device. */
  const shelvedPhotos = new Set<string>()

  const autosave = createAutosave<Draft>({
    save,
    onState(state) {
      saved = state.status === 'saved'
      if (saved) forgetBackup()
      if (!closed) options.onState(state)
    },
  })

  function pendingPhotos(letter: Letter): string[] {
    return letter.elements.flatMap((element) =>
      element.type === 'photo' && localPhotos.has(element.photoId) ? [element.photoId] : [],
    )
  }

  /** Opening the editor and leaving without writing must not create a letter. */
  function isUnwritten(draft: Draft): boolean {
    return letterId === null && isEmptyDraft(draft)
  }

  async function save(draft: Draft): Promise<void> {
    if (isUnwritten(draft)) return
    if (letterId === null) {
      const stored = await storage.create(withoutPending(toLetter(draft, uploadedPhotos)))
      backup?.remove(NEW_LETTER)
      letterId = stored.id
      remember(stored)
      keepBackup()
      if (!closed) onCreated(stored.id)
      if (pendingPhotos(toLetter(draft, uploadedPhotos)).length === 0) return
    }

    // A photo that fails must not hold back the words, so it is reported at the end.
    const photoError = await uploadPending(letterId, draft)
    const letter = toLetter(draft, uploadedPhotos)
    remember(await storage.save(letterId, withoutPending(letter)))
    keepBackup()
    if (photoError) throw photoError
  }

  function remember(stored: StoredLetter) {
    known = stored
    updatedAt = stored.updatedAt
  }

  async function uploadPending(id: string, draft: Draft): Promise<StorageError | null> {
    let failure: StorageError | null = null
    for (const photoId of new Set(pendingPhotos(toLetter(draft, uploadedPhotos)))) {
      try {
        uploadedPhotos.set(photoId, await storage.uploadPhoto(id, localPhotos.get(photoId)!.blob))
      } catch (error) {
        failure ??= toStorageError(error)
      }
    }
    return failure
  }

  function withoutPending(letter: Letter): Letter {
    const pending = new Set(pendingPhotos(letter))
    if (pending.size === 0) return letter
    return {
      ...letter,
      elements: letter.elements.filter(
        (element) => element.type !== 'photo' || !pending.has(element.photoId),
      ),
    }
  }

  function keepBackup() {
    if (!backup || latest === null) return
    const letter = toLetter(latest, uploadedPhotos)
    backedUp = backup.write(letterId ?? NEW_LETTER, {
      letter,
      basedOn: updatedAt,
      pendingPhotos: pendingPhotos(letter),
    })
  }

  function forgetBackup() {
    if (!backup) return
    backup.remove(letterId ?? NEW_LETTER)
    for (const photoId of shelvedPhotos) void backup.removePhoto(photoId).catch(() => undefined)
    shelvedPhotos.clear()
  }

  function keepLocal(photoId: string, blob: Blob) {
    localPhotos.set(photoId, { blob, url: URL.createObjectURL(blob) })
  }

  function hasEveryPhoto(): boolean {
    if (latest === null) return true
    const pending = pendingPhotos(toLetter(latest, uploadedPhotos))
    return pending.every((photoId) => shelvedPhotos.has(photoId))
  }

  /** Brings back the photos that were waiting, and drops the ones the device lost. */
  async function restore({ letter, pendingPhotos: pending }: Backup): Promise<Letter> {
    const lost = new Set<string>()
    for (const photoId of pending) {
      const blob = await backup?.readPhoto(photoId).catch(() => null)
      if (blob) {
        keepLocal(photoId, blob)
        shelvedPhotos.add(photoId)
      } else {
        lost.add(photoId)
      }
    }
    return {
      ...letter,
      elements: letter.elements.filter(
        (element) => element.type !== 'photo' || !lost.has(element.photoId),
      ),
    }
  }

  /** Opening starts over. What was pending is in the copy on this device, and sending it later
   * could replace what another device published meanwhile. */
  function startOver() {
    autosave.discard()
    latest = null
    saved = true
    if (!closed) options.onState({ status: 'saved' })
  }

  async function open(id: string | null): Promise<OpenedLetter> {
    startOver()
    letterId = id
    const copy = backup?.read(id ?? NEW_LETTER) ?? null
    if (id === null) {
      return copy
        ? { kind: 'draft', letter: await restore(copy), restored: true }
        : { kind: 'blank' }
    }

    let stored: StoredLetter
    try {
      stored = await storage.load(id)
    } catch (cause) {
      const error = toStorageError(cause)
      // Without a connection, what this device has is enough to keep writing.
      if (!copy || !error.isTemporary) throw error
      updatedAt = copy.basedOn
      return { kind: 'draft', letter: await restore(copy), restored: true }
    }

    remember(stored)
    if (stored.status === 'published') {
      // With another change here, going back to draft asks which one to keep.
      if (copy && isSameLetter(copy.letter, stored.letter)) backup?.remove(id)
      return { kind: 'published', stored }
    }
    if (!copy) return { kind: 'draft', letter: stored.letter, restored: false }

    const onDevice = await restore(copy)
    if (isSameLetter(copy.letter, stored.letter)) {
      backup?.remove(id)
      return { kind: 'draft', letter: stored.letter, restored: false }
    }
    if (copy.basedOn === stored.updatedAt) {
      return { kind: 'draft', letter: onDevice, restored: true }
    }
    return {
      kind: 'conflict',
      onDevice,
      saved: stored.letter,
      discardDevice: () => backup?.remove(id),
    }
  }

  function change(draft: Draft) {
    latest = draft
    // With nothing pending either, an empty sheet is not a change yet.
    if (saved && isUnwritten(draft)) return
    saved = false
    keepBackup()
    autosave.schedule(draft)
  }

  return {
    open,
    change,
    addPhoto(blob) {
      const photoId = crypto.randomUUID()
      keepLocal(photoId, blob)
      shelvedPhotos.add(photoId)
      backup?.savePhoto(photoId, blob).catch(() => shelvedPhotos.delete(photoId))
      return photoId
    },
    photoUrl(photoId) {
      const local = localPhotos.get(photoId)
      if (local) return local.url
      // Until the letter exists, the only photos are the ones it was opened with.
      return storage.photoUrl(letterId ?? NEW_LETTER, photoId)
    },
    async publish(draft, publishOptions) {
      change(draft)
      await autosave.flush()
      if (letterId === null) throw new StorageError('rejected')
      const published = await storage.publish(letterId, publishOptions)
      forgetBackup()
      return published
    },
    lastPublication: () => (known?.url ? known : null),
    retry: autosave.retry,
    isAtRisk: () => storage.persistent && !saved && !(backup && backedUp && hasEveryPhoto()),
    async close() {
      closed = true
      // What can't be sent stays in the copy on this device.
      await autosave.flush().catch(() => undefined)
      autosave.dispose()
      for (const { url } of localPhotos.values()) URL.revokeObjectURL(url)
    },
  }
}

/** Postgres can answer with the keys in another order, so the text of the JSON won't do. */
function isSameLetter(one: Letter, other: Letter): boolean {
  return canonical(one) === canonical(other)
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_, part: unknown) =>
    part !== null && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  )
}
