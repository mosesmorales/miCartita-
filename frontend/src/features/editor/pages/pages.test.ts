import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/shared/api'
import { createDeviceBackup, NEW_LETTER } from '../storage/device-backup'
import type { LetterStorage } from '../storage/types'
import EditorPage from './EditorPage.vue'
import LettersPage from './LettersPage.vue'

vi.mock('@/shared/api', () => ({ api: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }))

const Blank = { template: '<p />' }
const LetterEditor = { name: 'LetterEditor', template: '<p>El editor</p>' }

let session: { account: { name: string; email: string } | null }
let letters: object[]

beforeEach(() => {
  vi.resetAllMocks()
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
  localStorage.clear()
  letters = []
  session = { account: { name: 'Ana', email: 'ana@example.com' } }
  vi.mocked(api.GET as (path: string) => unknown).mockImplementation(async (path) => {
    if (path === '/api/session') return { data: session, response: new Response() }
    return session.account
      ? { data: letters, response: new Response() }
      : { error: { code: 'not_signed_in', detail: 'Inicia sesión.' }, response: new Response(null, { status: 401 }) }
  })
})

async function open(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Blank },
      { path: '/entrar', component: Blank },
      { path: '/mis-cartas', name: 'letters', component: LettersPage },
      { path: '/mis-cartas/nueva', name: 'letter-new', component: EditorPage },
      { path: '/mis-cartas/:id/editar', name: 'letter-edit', component: Blank },
      { path: '/mis-cartas/:id/qr', name: 'letter-qr', component: Blank },
    ],
  })
  await router.push(path)
  const page = mount({ template: '<RouterView />' }, {
    global: { plugins: [createPinia(), router], stubs: { LetterEditor } },
  })
  await flushPromises()
  return { page, router }
}

describe('without an account', () => {
  beforeEach(() => void (session.account = null))

  it.each(['/mis-cartas', '/mis-cartas/nueva'])('%s sends you to sign in and back', async (path) => {
    const { router } = await open(path)

    expect(router.currentRoute.value.path).toBe('/entrar')
    expect(router.currentRoute.value.query.next).toBe(path)
  })
})

it('asks to sign in again when the session ended, on a device that knows who is writing', async () => {
  localStorage.setItem('micartita:account', 'ana@example.com')
  session.account = null

  const { router } = await open('/mis-cartas/nueva')

  expect(router.currentRoute.value.path).toBe('/entrar')
})

it('does not open the copies that another account left on this device', async () => {
  localStorage.setItem('micartita:account', 'eva@example.com')
  const letter = { schemaVersion: 1, theme: { id: 'flores-prensadas', version: 1 }, sheetRatio: 2, elements: [] } as const
  const copy = { letter: { ...letter, elements: [] }, basedOn: null, pendingPhotos: [] }
  createDeviceBackup('eva@example.com').write(NEW_LETTER, copy)

  const { page } = await open('/mis-cartas/nueva')

  const { storage } = page.getComponent(LetterEditor).vm.$attrs as { storage: LetterStorage }
  expect(storage.backup!.read(NEW_LETTER)).toBeNull()
})

it('takes a published letter back to the editor', async () => {
  const theme = { id: 'flores-prensadas', version: 1 }
  const common = { theme, updatedAt: '2026-12-27T17:00:00Z' }
  letters = [
    { ...common, id: 'one', excerpt: 'Querida Ana:', status: 'published', slug: 'AbC' },
    { ...common, id: 'two', excerpt: 'Querido Beto:', status: 'draft', slug: 'DeF' },
    { ...common, id: 'three', excerpt: 'Querida Eva:', status: 'draft', slug: null },
  ]
  const { page, router } = await open('/mis-cartas')
  const [published, paused, draft] = page.findAll('li')
  expect(paused!.text()).toContain('su QR está en pausa')
  expect(draft!.text()).not.toContain('QR')
  expect(paused!.find('button').exists()).toBe(false)

  vi.mocked(api.POST as () => unknown).mockResolvedValue({ data: {}, response: new Response() })
  await published!.get('button').trigger('click')
  expect(api.POST).not.toHaveBeenCalled()
  await page.get('dialog .primary').trigger('click')
  await flushPromises()

  expect(api.POST).toHaveBeenCalledWith(
    '/api/letters/{letter_id}/reopen',
    expect.objectContaining({ params: { path: { letter_id: 'one' } } }),
  )
  expect(router.currentRoute.value.fullPath).toBe('/mis-cartas/one/editar')
})

it('says whose letters they are, and lets them leave', async () => {
  const { page, router } = await open('/mis-cartas')
  expect(page.get('h1').text()).toBe('Las cartas de Ana')

  vi.mocked(api.DELETE as () => unknown).mockResolvedValue({ data: { account: null }, response: new Response() })
  await page.get('.leave').trigger('click')
  await flushPromises()

  expect(router.currentRoute.value.name).toBe('home')
  expect(localStorage).toHaveLength(0)
})

it('opens the editor without a connection on a device that knows who is writing', async () => {
  localStorage.setItem('micartita:account', 'ana@example.com')
  vi.mocked(api.GET).mockRejectedValue(new TypeError('Failed to fetch'))

  const { page } = await open('/mis-cartas/nueva')

  expect(page.text()).toBe('El editor')
})
