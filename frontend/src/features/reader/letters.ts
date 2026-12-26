import { api } from '@/shared/api'
import type { Letter } from '@/shared/contracts'
import { getTheme, type ThemeKit } from '@/shared/themes'

export interface OpenLetter {
  state: 'open'
  letter: Letter
  theme: ThemeKit
  photoUrl: (photoId: string) => string
}

export interface LockedLetter {
  state: 'locked'
  theme: ThemeKit
  /** Empty when there is none. */
  hint: string
}

/** missing: no such letter. offline: no answer. failed: an answer that is of no use. */
export interface NoLetter {
  state: 'missing' | 'offline' | 'failed'
}

export type Reading = OpenLetter | LockedLetter | NoLetter

export type Unlocking = OpenLetter | NoLetter | { state: 'wrong' } | { state: 'blocked'; minutes: number }

/** Where the page gets the letters from. */
export interface LetterSource {
  read: (slug: string) => Promise<Reading>
  unlock: (slug: string, password: string) => Promise<Unlocking>
}

const PATIENCE_MS = 20_000

const letterApi: LetterSource = {
  async read(slug) {
    const { data, response } = await api.GET('/api/public/letters/{slug}', {
      params: { path: { slug } },
      signal: AbortSignal.timeout(PATIENCE_MS),
    })
    if (data?.access === 'open') return opened(slug, data.content)
    if (data?.access === 'locked') {
      const { theme, passwordHint } = data
      return { state: 'locked', theme: getTheme(theme.id, theme.version), hint: passwordHint }
    }
    return refused(response)
  },

  async unlock(slug, password) {
    const { data, response } = await api.POST('/api/public/letters/{slug}/unlock', {
      params: { path: { slug } },
      body: { password },
      signal: AbortSignal.timeout(PATIENCE_MS),
    })
    if (data?.access === 'open') return opened(slug, data.content)
    if (response.status === 403 || response.status === 422) return { state: 'wrong' }
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After')) || 60
      return { state: 'blocked', minutes: Math.ceil(seconds / 60) }
    }
    return refused(response)
  },
}

function opened(slug: string, letter: Letter): OpenLetter {
  return {
    state: 'open',
    letter,
    theme: getTheme(letter.theme.id, letter.theme.version),
    photoUrl: (photoId) => `/api/public/letters/${encodeURIComponent(slug)}/photos/${photoId}`,
  }
}

function refused(response: Response): NoLetter {
  return { state: response.status === 404 ? 'missing' : 'failed' }
}

export function readLetter(slug: string): Promise<Reading> {
  return answer(slug, (source) => source.read(slug))
}

export function unlockLetter(slug: string, password: string): Promise<Unlocking> {
  return answer(slug, (source) => source.unlock(slug, password))
}

async function answer<T>(
  slug: string,
  ask: (source: LetterSource) => Promise<T>,
): Promise<T | NoLetter> {
  try {
    // Real slugs are random, so none starts like this.
    if (!slug.startsWith('ejemplo-')) return await ask(letterApi)
    return await ask((await import('./example-letters')).exampleSource)
  } catch (error) {
    // fetch throws a TypeError without a connection, and a DOMException when it took too long.
    const unreachable = error instanceof TypeError || error instanceof DOMException
    return { state: unreachable ? 'offline' : 'failed' }
  }
}
