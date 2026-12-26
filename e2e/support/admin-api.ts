import { type APIRequestContext, type APIResponse, expect, request } from '@playwright/test'
import { ADMIN } from './sessions.ts'
import { readTarget } from './target.ts'

/**
 * Part of every text and password that these tests invent. After a run, looking for it
 * in the logs of the preview tells whether the site writes down what it should not.
 */
export const LOG_MARKER = 'canario-e2e'

export const PASSWORD = `${LOG_MARKER}-clave`

export interface LetterSummary {
  id: string
  slug: string | null
  status: 'draft' | 'published'
}

interface LetterOptions {
  text?: string
  photoId?: string
}

/** A small valid letter. */
export function letterContent({ text = `Hola, ${LOG_MARKER}.`, photoId }: LetterOptions = {}) {
  const box = { x: 0.5, width: 0.8, rotation: 0 }
  return {
    schemaVersion: 1,
    theme: { id: 'flores-prensadas', version: 1 },
    sheetRatio: 2,
    elements: [
      { ...box, type: 'text', text, y: 0.25, height: 0.3, fontSize: 0.067 },
      ...(photoId ? [{ ...box, type: 'photo', photoId, y: 0.7, height: 0.4 }] : []),
    ],
  }
}

/** The routes of the editor, called as the test user. */
export class AdminApi {
  private constructor(private readonly http: APIRequestContext) {}

  static async open(): Promise<AdminApi> {
    const { testedOrigin } = readTarget()
    const session = await request.newContext({ storageState: ADMIN })
    const { cookies } = await session.storageState()
    await session.dispose()

    const csrfToken = cookies.find(({ name }) => name === 'csrftoken')?.value ?? ''
    return new AdminApi(
      await request.newContext({
        baseURL: testedOrigin,
        storageState: ADMIN,
        extraHTTPHeaders: { 'X-CSRFToken': csrfToken, Origin: testedOrigin },
      }),
    )
  }

  close(): Promise<void> {
    return this.http.dispose()
  }

  save(id: string, content: object): Promise<APIResponse> {
    return this.http.patch(`/api/letters/${id}`, { data: { content } })
  }

  async createDraft(content: object = letterContent()): Promise<LetterSummary> {
    return expectJson(await this.http.post('/api/letters', { data: { content } }), 201)
  }

  async read(id: string): Promise<{ content: object }> {
    return expectJson(await this.http.get(`/api/letters/${id}`), 200)
  }

  async uploadPhoto(letterId: string, file: Buffer): Promise<{ id: string }> {
    const response = await this.http.post('/api/photos', {
      multipart: { letterId, file: { name: 'foto.png', mimeType: 'image/png', buffer: file } },
    })
    return expectJson(response, 201)
  }

  tryPublish(id: string, data: { password?: string; passwordHint?: string }) {
    return this.http.post(`/api/letters/${id}/publish`, { data })
  }

  /** Publishes a letter and returns its slug. */
  async publish(id: string, password?: string): Promise<string> {
    const response = await this.tryPublish(id, { password })
    const { slug } = await expectJson<LetterSummary>(response, 200)
    expect(slug).not.toBeNull()
    return slug!
  }

  async publishNew(options: LetterOptions & { password?: string } = {}): Promise<string> {
    const { id } = await this.createDraft(letterContent(options))
    return this.publish(id, options.password)
  }

  /** Publishes a letter that shows one photo. */
  async publishWithPhoto(
    file: Buffer,
    password?: string,
  ): Promise<{ slug: string; photoId: string }> {
    const { id } = await this.createDraft()
    const { id: photoId } = await this.uploadPhoto(id, file)
    await expectJson(await this.save(id, letterContent({ photoId })), 200)
    return { slug: await this.publish(id, password), photoId }
  }
}

async function expectJson<T>(response: APIResponse, status: number): Promise<T> {
  // Only the status: a report must not carry the text of a letter.
  expect(response.status(), `${new URL(response.url()).pathname} answered another status`).toBe(
    status,
  )
  return response.json()
}
