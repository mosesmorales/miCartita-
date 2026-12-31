import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

const invented = {
  VITE_CONTACT_NAME: 'Ana Inventada',
  VITE_CONTACT_ADDRESS: 'Calle Falsa 123, Colonia Inventada, 00000 Ciudad, Estado',
  VITE_CONTACT_EMAIL: 'hola@example.com',
}

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('scrollTo', vi.fn())
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function open(variables: Partial<typeof invented>) {
  for (const name of Object.keys(invented)) vi.stubEnv(name, undefined)
  for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
  const { default: PrivacyPage } = await import('./PrivacyPage.vue')
  const home = { path: '/', name: 'home', component: { template: '<p />' } }
  const router = createRouter({ history: createMemoryHistory(), routes: [home] })
  return mount(PrivacyPage, { global: { plugins: [router] } })
}

it('says who answers for the data, where, and how to write to them', async () => {
  const page = await open(invented)

  expect(page.get('.short').text()).toContain(
    `${invented.VITE_CONTACT_NAME}, con domicilio en ${invented.VITE_CONTACT_ADDRESS}`,
  )
  expect(page.get('.short a').attributes('href')).toBe('mailto:hola@example.com')
  expect(page.find('[role=note]').exists()).toBe(false)
})

it.each(Object.keys(invented))('admits that it is a test copy without %s', async (missing) => {
  const page = await open({ ...invented, [missing]: undefined })

  expect(page.get('[role=note]').text()).toContain('Esta copia de miCartita es de prueba')
  expect(page.find('a[href^=mailto]').exists()).toBe(false)
})
