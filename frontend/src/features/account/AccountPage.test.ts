import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes as privacyRoutes } from '@/features/privacy'
import { api } from '@/shared/api'
import { routes } from '.'

vi.mock('@/shared/api', () => ({ api: { GET: vi.fn(), POST: vi.fn() } }))

const ana = { name: 'Ana', email: 'ana@example.com' }
const Blank = { template: '<p />' }

let router: Router
let page: VueWrapper

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  answer('GET', 200, { account: null })
  // Someone who prefers less motion, so that nothing here waits for an animation.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
})

function answer(method: 'GET' | 'POST', status: number, body: unknown) {
  vi.mocked(api[method] as (...args: unknown[]) => unknown).mockResolvedValue({
    ...(status < 400 ? { data: body } : { error: body }),
    response: new Response(null, { status }),
  })
}

async function open(path: string) {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [...routes, ...privacyRoutes, { path: '/', name: 'home', component: Blank }, { path: '/:rest(.*)*', component: Blank }],
  })
  await router.push(path)
  page = mount({ template: '<RouterView />' }, {
    global: { plugins: [createPinia(), router] },
    attachTo: document.body,
  })
  await settle()
}

/** The sheet comes out in the next frame. */
async function settle() {
  await flushPromises()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await new Promise((resolve) => setTimeout(resolve))
  await flushPromises()
}

function field(label: string) {
  const { element } = page.findAll<HTMLLabelElement>('label').find((one) => one.text() === label)!
  return page.get<HTMLInputElement>(`[id="${element.htmlFor}"]`)
}
const envelope = () => page.get('.set').classes()

it('signs in, closes the envelope and goes back to where it came from', async () => {
  await open('/entrar?next=/mis-cartas/nueva')
  expect(envelope()).toContain('out')
  answer('POST', 200, { account: ana })

  await field('Correo').setValue(ana.email)
  await field('Contraseña').setValue('una clave inventada')
  await page.get('form').trigger('submit')
  await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/mis-cartas/nueva'))

  expect(vi.mocked(api.POST).mock.lastCall).toMatchObject([
    '/api/session',
    { body: { email: ana.email, password: 'una clave inventada' } },
  ])
})

it('creates an account signed by whoever writes', async () => {
  await open('/crear-cuenta')
  answer('POST', 201, { account: ana })

  await field('Tu nombre').setValue('Ana')
  expect(page.get('.sender').text()).toBe('De: Ana')
  await field('Correo').setValue(ana.email)
  await field('Contraseña').setValue('una clave inventada')
  await page.get('form').trigger('submit')
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/mis-cartas'))

  expect(vi.mocked(api.POST).mock.lastCall).toMatchObject([
    '/api/accounts',
    { body: { name: 'Ana', email: ana.email, password: 'una clave inventada' } },
  ])
})

it('says who answers for the data, when asked, before taking it', async () => {
  await open('/crear-cuenta')

  const policy = page.get<HTMLDetailsElement>('details')
  expect(policy.get('summary').text()).toBe('Ver políticas de privacidad')
  expect(policy.element.open).toBe(false)
  expect(policy.text()).toContain('es responsable de tus datos')
  const notice = policy.get('a[target]')
  // In another tab: what is already written stays.
  expect(notice.attributes()).toMatchObject({ href: '/privacidad', target: '_blank' })
})

it('says what is missing without asking the site', async () => {
  await open('/crear-cuenta')

  await field('Tu nombre').setValue('Ana')
  await page.get('form').trigger('submit')
  await settle()

  expect(api.POST).not.toHaveBeenCalled()
  expect(page.findAll('.problem').map((one) => one.text())).toEqual([
    'Escribe tu correo.',
    'Escribe tu contraseña.',
  ])
  expect(document.activeElement).toBe(field('Correo').element)
})

it('keeps what was written when it is refused', async () => {
  await open('/entrar')
  const detail = 'Ese correo y esa contraseña no van juntos.'
  answer('POST', 403, { code: 'wrong_credentials', detail, problems: [] })

  await field('Correo').setValue(ana.email)
  await field('Contraseña').setValue('otra clave inventada')
  await page.get('form').trigger('submit')
  await settle()

  expect(page.get('[role=alert]').text()).toBe(detail)
  expect(field('Correo').element.value).toBe(ana.email)
  expect(document.activeElement).toBe(field('Contraseña').element)
  expect(envelope()).toContain('out')
})

it('changes the sheet and keeps where to go next', async () => {
  await open('/entrar?next=/mis-cartas/nueva')
  await field('Correo').setValue(ana.email)

  await page.get('.switch a').trigger('click')
  await settle()

  expect(router.currentRoute.value.fullPath).toBe('/crear-cuenta?next=/mis-cartas/nueva')
  expect(page.get('h1').text()).toBe('Crea tu cuenta')
  expect(document.title).toBe('Crea tu cuenta · miCartita')
  expect(field('Correo').element.value).toBe(ana.email)
  expect(envelope()).toContain('out')
})

it('does not ask again to whoever has already signed in', async () => {
  answer('GET', 200, { account: ana })

  await open('/entrar?next=https://example.com/')

  expect(router.currentRoute.value.path).toBe('/mis-cartas')
})
