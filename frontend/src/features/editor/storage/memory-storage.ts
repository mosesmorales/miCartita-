import type { Letter } from '@/shared/contracts'
import { StorageError } from './errors'
import type { LetterStorage, StoredLetter } from './types'

export interface MemoryStorageOptions {
  /** Complete address for the QR of a letter that nobody else can open. */
  publicUrl: (slug: string) => string
  /** Photos of the initial letter, which nobody uploaded here. */
  photoUrl?: (photoId: string) => string | undefined
}

/** Keeps everything in this tab and forgets it when it closes. Nothing leaves the browser. */
export function createMemoryStorage({ publicUrl, photoUrl }: MemoryStorageOptions): LetterStorage {
  const letters = new Map<string, StoredLetter>()
  const photos = new Map<string, string>()
  let saves = 0

  function find(id: string): StoredLetter {
    const stored = letters.get(id)
    if (!stored) throw new StorageError('not-found')
    return stored
  }

  function findDraft(id: string): StoredLetter {
    const stored = find(id)
    if (stored.status === 'published') throw new StorageError('published')
    return stored
  }

  function keep(id: string, letter: Letter): StoredLetter {
    saves += 1
    const stored: StoredLetter = {
      id,
      status: 'draft',
      letter: structuredClone(letter),
      updatedAt: String(saves),
      url: null,
    }
    letters.set(id, stored)
    return stored
  }

  return {
    persistent: false,
    create: async (letter) => keep(crypto.randomUUID(), letter),
    load: async (id) => find(id),
    save: async (id, letter) => {
      findDraft(id)
      return keep(id, letter)
    },
    publish: async (id) => {
      const stored = findDraft(id)
      const slug = id.replaceAll('-', '').slice(0, 12)
      const url = publicUrl(slug)
      letters.set(id, { ...stored, status: 'published', url })
      return { slug, url }
    },
    uploadPhoto: async (_letterId, photo) => {
      const photoId = crypto.randomUUID()
      photos.set(photoId, URL.createObjectURL(photo))
      return photoId
    },
    photoUrl: (_letterId, photoId) => photos.get(photoId) ?? photoUrl?.(photoId),
  }
}
