import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exampleLetters } from '@/shared/contracts'
import { readLetter, unlockLetter } from './letters'

// The client of the API keeps the fetch that it finds when it loads, so this has to come first.
const fetch = vi.hoisted(() => (globalThis.fetch = vi.fn<typeof globalThis.fetch>()))

const letter = exampleLetters[0]!
const problem = { code: 'not_found', detail: '', problems: [] }

function answer(status: number, body: unknown, headers = {}) {
  fetch.mockResolvedValue(Response.json(body, { status, headers }))
}

function lastRequest(): Request {
  return fetch.mock.lastCall![0] as Request
}

beforeEach(() => {
  fetch.mockReset()
})

describe('readLetter', () => {
  it('brings the letter, its theme and the address of its photos', async () => {
    answer(200, { access: 'open', content: letter })

    const reading = await readLetter('AbCdEfGhIjKl')

    expect(new URL(lastRequest().url).pathname).toBe('/api/public/letters/AbCdEfGhIjKl')
    expect(reading).toMatchObject({
      state: 'open',
      letter,
      theme: { theme: { id: letter.theme.id, version: letter.theme.version } },
    })
    if (reading.state !== 'open') throw new Error('unreachable')
    expect(reading.photoUrl('una-foto')).toBe('/api/public/letters/AbCdEfGhIjKl/photos/una-foto')
  })

  it('says that it needs a password, with the theme and the hint', async () => {
    const theme = { id: 'papel-kraft', version: 1 }
    answer(200, { access: 'locked', theme, passwordHint: 'Una fruta' })

    expect(await readLetter('AbCdEfGhIjKl')).toMatchObject({
      state: 'locked',
      hint: 'Una fruta',
      theme: { theme },
    })
  })

  it.each([
    ['missing', 404],
    ['failed', 500],
  ])('is %s with a %i', async (state, status) => {
    answer(status, problem)

    expect(await readLetter('AbCdEfGhIjKl')).toEqual({ state })
  })

  it('is offline when the network does not answer', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await readLetter('AbCdEfGhIjKl')).toEqual({ state: 'offline' })
  })

  it('fails with a theme that this version of the page does not know', async () => {
    const theme = { id: 'del-futuro', version: 1 }
    answer(200, { access: 'locked', theme, passwordHint: '' })

    expect(await readLetter('AbCdEfGhIjKl')).toEqual({ state: 'failed' })
  })

  it('fails when a page comes instead of a letter', async () => {
    fetch.mockResolvedValue(new Response('<!doctype html>', { status: 200 }))

    expect(await readLetter('AbCdEfGhIjKl')).toEqual({ state: 'failed' })
  })
})

describe('unlockLetter', () => {
  it('sends the password and brings the letter', async () => {
    answer(200, { access: 'open', content: letter })

    expect(await unlockLetter('AbCdEfGhIjKl', 'durazno')).toMatchObject({ state: 'open', letter })
    expect(new URL(lastRequest().url).pathname).toBe('/api/public/letters/AbCdEfGhIjKl/unlock')
    expect(await lastRequest().json()).toEqual({ password: 'durazno' })
  })

  it('tells a wrong password', async () => {
    answer(403, { ...problem, code: 'wrong_password' })

    expect(await unlockLetter('AbCdEfGhIjKl', 'melón')).toEqual({ state: 'wrong' })
  })

  it('says how long to wait after too many attempts', async () => {
    answer(429, { ...problem, code: 'too_many_attempts' }, { 'Retry-After': '601' })

    expect(await unlockLetter('AbCdEfGhIjKl', 'melón')).toEqual({ state: 'blocked', minutes: 11 })
  })
})

describe('the example letters', () => {
  it.each(exampleLetters.map(({ theme }) => theme.id))('/c/ejemplo-%s', async (id) => {
    expect(await readLetter(`ejemplo-${id}`)).toMatchObject({
      state: 'open',
      letter: { theme: { id } },
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('/c/ejemplo-clave opens with its password', async () => {
    expect(await readLetter('ejemplo-clave')).toMatchObject({ state: 'locked' })
    expect(await unlockLetter('ejemplo-clave', 'otra')).toEqual({ state: 'wrong' })
    expect(await unlockLetter('ejemplo-clave', 'churro')).toMatchObject({ state: 'open' })
  })
})
