import { letterUrl } from '@/features/qr'
import { api, type ApiError } from '@/shared/api'
import type { Letter } from '@/shared/contracts'

import { createDeviceBackup } from './device-backup'
import { StorageError, toStorageError, type StorageErrorKind } from './errors'
import type { LetterStorage, LetterSummary, StoredLetter } from './types'

/** A request without an answer after this long counts as no connection. */
const TIMEOUT_MS = 20_000
const PHOTO_TIMEOUT_MS = 90_000

/** What the API takes from any account: MAX_LETTER_BYTES in the letters app. */
const MAX_LETTER_BYTES = 64 * 1024

const KINDS: Record<number, StorageErrorKind> = {
  401: 'signed-out',
  // Not even a new CSRF cookie was enough: see send(). Signing in brings another one.
  403: 'signed-out',
  404: 'not-found',
  409: 'published',
  429: 'unavailable',
}

interface Answer<T> {
  readonly data?: T
  readonly error?: unknown
  readonly response: Response
}

async function send<T>(
  request: (signal: AbortSignal) => Promise<Answer<T>>,
  timeout = TIMEOUT_MS,
): Promise<T> {
  let answer = await ask(request, timeout)
  if (codeOf(answer) === 'csrf_failed') {
    // The browser lost the cookie that every write needs. This brings it back, and without it
    // the letter would stay on this device while the session is still open.
    await ask((signal) => api.GET('/api/session', { signal }), TIMEOUT_MS)
    answer = await ask(request, timeout)
  }
  const { data, response } = answer
  if (response.ok && data !== undefined) return data
  if (codeOf(answer) === 'limit_reached') throw new StorageError('full')
  throw new StorageError(KINDS[response.status] ?? (response.status >= 500 ? 'unavailable' : 'rejected'))
}

async function ask<T>(
  request: (signal: AbortSignal) => Promise<Answer<T>>,
  timeout: number,
): Promise<Answer<T>> {
  try {
    return await request(AbortSignal.timeout(timeout))
  } catch (cause) {
    throw new StorageError('offline', { cause })
  }
}

/** The API gives the same code to a letter that is too long and to one with something wrong. */
async function sendLetter<T>(
  letter: Letter,
  request: (signal: AbortSignal) => Promise<Answer<T>>,
): Promise<T> {
  try {
    return await send(request)
  } catch (error) {
    const bytes = new TextEncoder().encode(JSON.stringify(letter)).length
    const isTooLong = toStorageError(error).kind === 'rejected' && bytes > MAX_LETTER_BYTES
    throw isTooLong ? new StorageError('too-long') : error
  }
}

function codeOf({ error }: Answer<unknown>): string | undefined {
  return (error as ApiError | undefined)?.code
}

export async function listLetters(): Promise<LetterSummary[]> {
  return send((signal) => api.GET('/api/letters', { signal }))
}

export async function reopenLetter(id: string): Promise<void> {
  await send((signal) =>
    api.POST('/api/letters/{letter_id}/reopen', { params: { path: { letter_id: id } }, signal }),
  )
}

type Answered = Omit<LetterSummary, 'theme' | 'excerpt'> & Pick<StoredLetter, 'hasPassword'>

function toStored(answered: Answered, letter: Letter): StoredLetter {
  const { id, status, updatedAt, slug, hasPassword } = answered
  return { id, status, updatedAt, letter, url: slug ? letterUrl(slug) : null, hasPassword }
}

/** My letters, in the API. It needs a session. `owner` tells whose are the copies on this device. */
export function createApiStorage(owner: string): LetterStorage {
  return {
    persistent: true,
    backup: createDeviceBackup(owner),
    async create(letter) {
      const saved = await sendLetter(letter, (signal) =>
        api.POST('/api/letters', { body: { content: letter }, signal }),
      )
      return toStored(saved, letter)
    },
    async load(id) {
      const saved = await send((signal) =>
        api.GET('/api/letters/{letter_id}', { params: { path: { letter_id: id } }, signal }),
      )
      return toStored(saved, saved.content)
    },
    async save(id, letter) {
      const saved = await sendLetter(letter, (signal) =>
        api.PATCH('/api/letters/{letter_id}', {
          params: { path: { letter_id: id } },
          body: { content: letter },
          signal,
        }),
      )
      return toStored(saved, letter)
    },
    async publish(id, { password, hint, removePassword = false }) {
      const { slug } = await send((signal) =>
        api.POST('/api/letters/{letter_id}/publish', {
          params: { path: { letter_id: id } },
          body: password
            ? { password, passwordHint: hint || null, removePassword }
            : { removePassword },
          signal,
        }),
      )
      if (!slug) throw new StorageError('unavailable')
      return { slug, url: letterUrl(slug) }
    },
    reopen: reopenLetter,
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
