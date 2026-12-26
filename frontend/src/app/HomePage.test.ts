import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import HomePage from './HomePage.vue'

it('shows a sheet of paper for every theme', () => {
  const page = mount(HomePage)

  expect(page.get('h1').text()).toBe('miCartita')
  expect(page.findAll('h2').map((title) => title.text()).sort()).toEqual([
    'Dulce Navidad',
    'Flores prensadas',
    'Noche estrellada',
    'Nochebuena',
    'Papel kraft',
    'Pino nevado',
  ])
})
