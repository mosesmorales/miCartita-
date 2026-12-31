import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes as accountRoutes } from '@/features/account'
import { routes as demoRoutes } from '@/features/demo'
import { routes as editorRoutes } from '@/features/editor'
import { routes as privacyRoutes } from '@/features/privacy'
import { api } from '@/shared/api'
import { getLatestThemes } from '@/shared/themes'
import { routes as landingRoutes } from '.'
import LandingPage from './LandingPage.vue'

vi.mock('@/shared/api', () => ({ api: { GET: vi.fn() } }))

const routes = [...landingRoutes, ...accountRoutes, ...editorRoutes, ...demoRoutes, ...privacyRoutes]

/** What the page watches, and what to call when it comes into view. */
const watched = new Map<Element, () => void>()
class FakeObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe(target: Element) {
    const entry = { target, isIntersecting: true } as IntersectionObserverEntry
    watched.set(target, () => this.callback([entry], this as unknown as IntersectionObserver))
  }
  disconnect() {}
}

let page: VueWrapper

beforeEach(() => {
  vi.resetAllMocks()
  watched.clear()
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  // Someone who prefers less motion, so that nothing here waits for an animation.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  document.cookie = 'csrftoken=; max-age=0'
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
})

async function open() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  page = mount(LandingPage, {
    // jsdom has no canvas to draw it on. It has its own tests.
    global: { plugins: [createPinia(), router], stubs: { ThemedQr: true } },
  })
  await flushPromises()
  return page.findAll('a').map((link) => [link.text(), link.attributes('href')])
}

it('says what it is for, and how to begin with and without an account', async () => {
  const links = await open()

  expect(page.get('h1').text()).toBe('Regala una carta que se abre con un QR')
  expect(links).toEqual([
    ['Entrar', '/entrar'],
    ['Crear cuenta', '/crear-cuenta'],
    ['Crear mi cuenta', '/crear-cuenta'],
    ['Probar sin cuenta', '/demo/editor'],
    ['Crear mi cuenta', '/crear-cuenta'],
    ['Probar sin cuenta', '/demo/editor'],
    ['Aviso de privacidad', '/privacidad'],
  ])
  expect(api.GET).not.toHaveBeenCalled()
})

it('takes whoever has an account to their letters', async () => {
  document.cookie = 'csrftoken=abc'
  vi.mocked(api.GET as (...args: unknown[]) => unknown).mockResolvedValue({
    data: { account: { name: 'Ana', email: 'ana@example.com' } },
    response: new Response(),
  })

  const links = await open()

  expect(links[0]).toEqual(['Mis cartas', '/mis-cartas'])
  expect(links[1]).toEqual(['Escribir una carta', '/mis-cartas/nueva'])
  expect(links.flat()).not.toContain('/crear-cuenta')
})

it('lets you open the example letter of every theme', async () => {
  await open()

  const papers = page.findAll('.open-it label')
  expect(papers.map((paper) => paper.text())).toEqual(getLatestThemes().map(({ theme }) => theme.name))
})

it('decorates the letter when its step is read, and again when asked', async () => {
  await open()
  const ornaments = () =>
    page.findAll('.top [data-element-id^=ornament]').map((one) => one.attributes('data-element-id'))
  expect(ornaments()).toEqual([])

  const step = page.findAll('.how li').find((one) => one.text().includes('Decórala'))!
  watched.get(step.element)!()
  await flushPromises()
  const first = ornaments()
  expect(first.length).toBeGreaterThan(3)

  await step.get('button').trigger('click')
  expect(ornaments().length).toBeGreaterThan(0)
  expect(ornaments()).not.toContain(first[0])
})
