// @vitest-environment node
// The forms and files of jsdom can't travel in the Request of Node, so here all of them are Node's.
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { exampleLetters } from '@/shared/contracts'
import type { LetterStorage } from './types'

vi.mock('@/features/qr', () => ({ letterUrl: (slug: string) => `https://example.com/c/${slug}` }))

const id = '8ecaec2f-0fb9-4bc6-8f5b-c0a35f7761dc'
const letter = exampleLetters[0]!
const respond = vi.fn<(request: Request) => Promise<Response>>()

// What the client reads from the page. It keeps the fetch that it finds when it loads.
vi.stubGlobal('window', { location: { origin: 'http://localhost' } })
vi.stubGlobal('document', { cookie: '' })
vi.stubGlobal('fetch', respond)
const { createApiStorage } = await import('./api-storage')

describe('API storage', () => {
  let storage: LetterStorage

  beforeEach(() => {
    respond.mockReset()
    storage = createApiStorage('ana@example.com')
  })

  it('opens a published letter with its address', async () => {
    respond.mockResolvedValue(
      Response.json({ content: letter, slug: 'AbC', status: 'published', updatedAt: 'hoy' }),
    )

    expect(await storage.load(id)).toEqual({
      id,
      letter,
      status: 'published',
      updatedAt: 'hoy',
      url: 'https://example.com/c/AbC',
    })
    expect(respond.mock.calls[0]![0].url).toMatch(new RegExp(`/api/letters/${id}$`))
  })

  it('sends the photo as a form', async () => {
    respond.mockResolvedValue(Response.json({ id: 'photo-id' }, { status: 201 }))

    const photo = new Blob(['made-up'], { type: 'image/webp' })
    expect(await storage.uploadPhoto(id, photo)).toBe('photo-id')

    const sent = await respond.mock.calls[0]![0].formData()
    expect(sent.get('letterId')).toBe(id)
    expect(sent.get('file')).toMatchObject({ size: 7, type: 'image/webp' })
  })

  it('sends a hint only with a password', async () => {
    respond.mockImplementation(async () => Response.json({ slug: 'AbC' }))

    await storage.publish(id, { password: 'girasol', hint: '' })
    await storage.publish(id, { hint: 'sola' })

    const bodies = await Promise.all(respond.mock.calls.map(([request]) => request.json()))
    expect(bodies).toEqual([{ password: 'girasol', passwordHint: null }, {}])
  })

  it.each([
    [401, 'signed-out'],
    [403, 'signed-out'],
    [404, 'not-found'],
    [409, 'published'],
    [422, 'rejected'],
    [503, 'unavailable'],
  ])('explains a %i as "%s"', async (status, kind) => {
    respond.mockResolvedValue(Response.json({ code: 'made-up' }, { status }))

    await expect(storage.save(id, letter)).rejects.toMatchObject({ kind })
  })

  it('tells when the account has no room left', async () => {
    respond.mockResolvedValue(Response.json({ code: 'limit_reached' }, { status: 422 }))

    await expect(storage.save(id, letter)).rejects.toMatchObject({ kind: 'full' })
  })

  it('knows that there is no connection', async () => {
    respond.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(storage.save(id, letter)).rejects.toMatchObject({ kind: 'offline' })
  })
})
