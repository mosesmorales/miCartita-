import { letterUrl } from '@/features/qr'
import { api } from '@/shared/api'

import { createDeviceBackup } from './device-backup'
import { StorageError, type StorageErrorKind } from './errors'
import type { LetterStorage, LetterSummary } from './types'

/** A request without an answer after this long counts as no connection. */
const TIMEOUT_MS = 20_000
const PHOTO_TIMEOUT_MS = 90_000

const KINDS: Record<number, StorageErrorKind> = {
  401: 'signed-out',
  // The only 403 of these routes is a missing CSRF cookie, and signing in brings it back.
  403: 'signed-out',
  404: 'not-found',
  409: 'published',
  429: 'unavailable',
}

interface Answer<T> {
  readonly data?: T
  readonly response: Response
}

async function send<T>(
  request: (signal: AbortSignal) => Promise<Answer<T>>,
  timeout = TIMEOUT_MS,
): Promise<T> {
  let answer: Answer<T>
  try {
    answer = await request(AbortSignal.timeout(timeout))
  } catch (cause) {
    throw new StorageError('offline', { cause })
  }
  const { data, response } = answer
  if (response.ok && data !== undefined) return data
  throw new StorageError(KINDS[response.status] ?? (response.status >= 500 ? 'unavailable' : 'rejected'))
}

export async function listLetters(): Promise<LetterSummary[]> {
  return send((signal) => api.GET('/api/letters', { signal }))
}

/** My letters, in the API. It needs the session of the administrator. */
export function createApiStorage(): LetterStorage {
  return {
    persistent: true,
    backup: createDeviceBackup(),
    async create(letter) {
      const { id, updatedAt } = await send((signal) =>
        api.POST('/api/letters', { body: { content: letter }, signal }),
      )
      return { id, updatedAt, status: 'draft', letter, url: null }
    },
    async load(id) {
      const { content, slug, status, updatedAt } = await send((signal) =>
        api.GET('/api/letters/{letter_id}', { params: { path: { letter_id: id } }, signal }),
      )
      return { id, status, updatedAt, letter: content, url: slug ? letterUrl(slug) : null }
    },
    async save(id, letter) {
      const { updatedAt } = await send((signal) =>
        api.PATCH('/api/letters/{letter_id}', {
          params: { path: { letter_id: id } },
          body: { content: letter },
          signal,
        }),
      )
      return { id, updatedAt, status: 'draft', letter, url: null }
    },
    async publish(id, { password, hint }) {
      const { slug } = await send((signal) =>
        api.POST('/api/letters/{letter_id}/publish', {
          params: { path: { letter_id: id } },
          body: password ? { password, passwordHint: hint || null } : {},
          signal,
        }),
      )
      if (!slug) throw new StorageError('unavailable')
      return { slug, url: letterUrl(slug) }
    },
    async uploadPhoto(letterId, photo) {
      const form = new FormData()
      form.set('letterId', letterId)
      form.set('file', photo, 'foto')
      const { id } = await send(
        (signal) =>
          api.POST('/api/photos', {
            // The generated types describe a file as text. It travels as the form above.
            body: { letterId, file: '' },
            bodySerializer: () => form,
            signal,
          }),
        PHOTO_TIMEOUT_MS,
      )
      return id
    },
    photoUrl: (_letterId, photoId) => `/api/photos/${photoId}`,
  }
}
