import { readFileSync } from 'node:fs'
import {
  type APIRequestContext,
  type APIResponse,
  expect,
  request as http,
  test as base,
} from '@playwright/test'
import { AdminApi, letterContent, LOG_MARKER, PASSWORD } from '../../support/admin-api.ts'
import { ADMIN } from '../../support/sessions.ts'

// `request` belongs to a visitor without an account. `admin` is the test user.
const test = base.extend<{ admin: AdminApi }>({
  admin: async ({}, use) => {
    const admin = await AdminApi.open()
    await use(admin)
    await admin.close()
  },
})

const picture = readFileSync(new URL('../../fixtures/qr-sample.png', import.meta.url))
const MISSING_ID = '00000000-0000-4000-8000-000000000000'

/** Every route of the editor. The writes come first. */
function editorRoutes(letterId: string) {
  const content = letterContent({ text: `Cambio sin permiso, ${LOG_MARKER}.` })
  return {
    writes: [
      ['POST', '/api/letters', { data: { content } }],
      ['PATCH', `/api/letters/${letterId}`, { data: { content } }],
      ['POST', `/api/letters/${letterId}/publish`, { data: {} }],
      [
        'POST',
        '/api/photos',
        {
          multipart: {
            letterId,
            file: { name: 'foto.png', mimeType: 'image/png', buffer: picture },
          },
        },
      ],
    ],
    reads: [
      ['GET', '/api/letters', {}],
      ['GET', `/api/letters/${letterId}`, {}],
      ['GET', `/api/photos/${MISSING_ID}`, {}],
    ],
  } as const
}

function unlock(request: APIRequestContext, slug: string, password: string) {
  return request.post(`/api/public/letters/${slug}/unlock`, { data: { password } })
}

/** Vercel turns down some addresses by itself, so Django never sees them. A local server cannot. */
function isTurnedDownByVercel(response: APIResponse): boolean {
  return response.status() === 400 && response.headers()['x-vercel-error'] === 'BAD_REQUEST'
}

test('nobody edits or lists letters without signing in', async ({ request, admin, baseURL }) => {
  const draft = await admin.createDraft()
  const before = await admin.read(draft.id)
  const { writes, reads } = editorRoutes(draft.id)

  // Anyone can get a CSRF token from the login page. With it, only the session is missing.
  await request.get('/admin/login/')
  const { cookies } = await request.storageState()
  const token = cookies.find(({ name }) => name === 'csrftoken')!.value
  const headers = { 'X-CSRFToken': token, Origin: baseURL! }

  for (const [method, path, options] of [...writes, ...reads]) {
    const response = await request.fetch(path, { method, headers, ...options })
    expect(response.status(), `${method} ${path}`).toBe(401)
  }
  expect(await admin.read(draft.id)).toEqual(before)
})

test('another site cannot write with my session', async ({ admin, baseURL }) => {
  const draft = await admin.createDraft()
  const before = await admin.read(draft.id)
  const withoutToken = await http.newContext({ baseURL, storageState: ADMIN })

  for (const [method, path, options] of editorRoutes(draft.id).writes) {
    const response = await withoutToken.fetch(path, { method, ...options })
    expect(response.status(), `${method} ${path}`).toBe(403)
    expect(await response.json()).toMatchObject({ code: 'csrf_failed' })
  }
  expect(await admin.read(draft.id)).toEqual(before)
  await withoutToken.dispose()
})

test('a draft looks the same as a letter that does not exist', async ({ request, admin }) => {
  const draft = await admin.createDraft()
  expect(draft.slug).toBeNull()

  const responses = await Promise.all(
    [draft.id, MISSING_ID, 'AbCdEfGhIjKl'].map((slug) =>
      request.get(`/api/public/letters/${slug}`),
    ),
  )
  const bodies = await Promise.all(responses.map((response) => response.text()))

  expect(responses.map((response) => response.status())).toEqual([404, 404, 404])
  expect(new Set(bodies).size).toBe(1)
})

test('characters that the database refuses are an ordinary mistake', async ({ request, admin }) => {
  const halfEmoji = `\ud800${LOG_MARKER}`
  const missing = await request.get(`/api/public/letters/${MISSING_ID}`)
  const withNull = await request.get('/api/public/letters/%00abc')
  if (!isTurnedDownByVercel(withNull)) {
    expect(withNull.status()).toBe(404)
    expect(await withNull.text()).toBe(await missing.text())
  }
  const unlockWithNull = await unlock(request, '%00abc', PASSWORD)
  if (!isTurnedDownByVercel(unlockWithNull)) expect(unlockWithNull.status()).toBe(404)

  const slug = await admin.publishNew({ password: PASSWORD })
  expect((await unlock(request, slug, halfEmoji)).status()).toBe(403)

  const { id } = await admin.createDraft()
  expect((await admin.tryPublish(id, { password: halfEmoji })).status()).toBe(422)
  const passwordHint = `\0${LOG_MARKER}`
  expect((await admin.tryPublish(id, { password: PASSWORD, passwordHint })).status()).toBe(422)
})

test('the link of a letter cannot be guessed', async ({ admin }) => {
  const slugs = [await admin.publishNew(), await admin.publishNew()]

  // 12 characters of 6 random bits each.
  for (const slug of slugs) expect(slug).toMatch(/^[A-Za-z0-9_-]{12}$/)
  expect(slugs[0]).not.toBe(slugs[1])
})

test('a published letter never changes', async ({ request, admin }) => {
  const { id } = await admin.createDraft()
  const slug = await admin.publish(id)
  const before = await (await request.get(`/api/public/letters/${slug}`)).json()

  const response = await admin.save(id, letterContent({ text: `Otro texto, ${LOG_MARKER}.` }))

  expect(response.status()).toBe(409)
  expect(await (await request.get(`/api/public/letters/${slug}`)).json()).toEqual(before)
})

test('a letter with a password says nothing until it is right', async ({ request, admin }) => {
  const slug = await admin.publishNew({ password: PASSWORD })

  const locked = await request.get(`/api/public/letters/${slug}`)
  expect(await locked.json()).toMatchObject({ access: 'locked' })
  expect((await locked.text()).includes(LOG_MARKER)).toBe(false)

  const wrong = await unlock(request, slug, `${LOG_MARKER}-otra`)
  expect(wrong.status()).toBe(403)
  expect((await wrong.text()).includes(LOG_MARKER)).toBe(false)

  expect((await unlock(request, slug, PASSWORD)).status()).toBe(200)
  const open = await request.get(`/api/public/letters/${slug}`)
  expect(await open.json()).toMatchObject({ access: 'open' })
})

test('the permit of a letter does not open another one', async ({ request, admin, baseURL }) => {
  const [mine, other] = [
    await admin.publishNew({ password: PASSWORD }),
    await admin.publishNew({ password: PASSWORD }),
  ]
  await unlock(request, mine, PASSWORD)
  const { cookies, origins } = await request.storageState()
  expect(cookies.find(({ name }) => name === 'letter_permit')).toMatchObject({
    httpOnly: true,
    sameSite: 'Strict',
  })

  // The path of the cookie keeps a browser from sending it with another letter. Someone
  // could still send it by hand, which is what widening the path does here.
  const intruder = await http.newContext({
    baseURL,
    storageState: { origins, cookies: cookies.map((cookie) => ({ ...cookie, path: '/' })) },
  })
  const letters = await Promise.all(
    [mine, other].map(async (slug) => (await intruder.get(`/api/public/letters/${slug}`)).json()),
  )
  expect(letters.map(({ access }) => access)).toEqual(['open', 'locked'])
  await intruder.dispose()
})

test('too many wrong passwords also stop the right one', async ({ request, admin }) => {
  const slug = await admin.publishNew({ password: PASSWORD })

  const statuses: number[] = []
  for (let attempt = 0; attempt < 20 && statuses.at(-1) !== 429; attempt += 1) {
    statuses.push((await unlock(request, slug, `${LOG_MARKER}-${attempt}`)).status())
  }
  expect(new Set(statuses.slice(0, -1))).toEqual(new Set([403]))
  expect(statuses.at(-1), 'There is no limit after 20 attempts').toBe(429)

  const response = await unlock(request, slug, PASSWORD)
  expect(response.status()).toBe(429)
  expect(Number(response.headers()['retry-after'])).toBeGreaterThan(0)
})

test('a photo needs the permit and the link of its own letter', async ({ request, admin }) => {
  const { slug, photoId } = await admin.publishWithPhoto(picture, PASSWORD)
  const otherSlug = await admin.publishNew()
  const photoOf = (letter: string) => request.get(`/api/public/letters/${letter}/photos/${photoId}`)

  expect((await photoOf(slug)).status()).toBe(403)
  expect((await photoOf(otherSlug)).status()).toBe(404)

  const opened = await unlock(request, slug, PASSWORD)
  const photo = await photoOf(slug)
  expect(photo.status()).toBe(200)
  expect(photo.headers()['content-type']).toBe('image/png')
  expect((await photo.body()).equals(picture)).toBe(true)

  // Nobody learns where the file is stored, so nobody can skip the check above.
  const everything = (await opened.text()) + JSON.stringify([opened.headers(), photo.headers()])
  expect(everything.includes('blob.vercel-storage.com')).toBe(false)
})

test('search engines and shared caches never keep a letter', async ({ request, admin }) => {
  const { slug, photoId } = await admin.publishWithPhoto(picture)
  const locked = await admin.publishNew({ password: PASSWORD })

  for (const path of [
    `/api/public/letters/${slug}`,
    `/api/public/letters/${slug}/photos/${photoId}`,
    `/api/public/letters/${locked}`,
    '/api/public/letters/AbCdEfGhIjKl',
  ]) {
    const headers = (await request.get(path)).headers()
    expect(headers['x-robots-tag'], path).toContain('noindex')
    expect(headers['cache-control'], path).toContain('private')
  }
})
