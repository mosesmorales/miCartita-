import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/shared/api'
import EditorPage from './EditorPage.vue'
import LettersPage from './LettersPage.vue'

vi.mock('@/shared/api', () => ({ api: { GET: vi.fn(), DELETE: vi.fn() } }))

const Blank = { template: '<p />' }
const LetterEditor = { name: 'LetterEditor', template: '<p>El editor</p>' }

let session: { account: { name: string; email: string } | null }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  session = { account: { name: 'Ana', email: 'ana@example.com' } }
  vi.mocked(api.GET as (path: string) => unknown).mockImplementation(async (path) => {
    if (path === '/api/session') return { data: session, response: new Response() }
    return session.account
      ? { data: [], response: new Response() }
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
