import { expect, it } from 'vitest'
import { pageAfter, signInPath } from './next'

it('comes back to the page that asked to sign in', () => {
  const path = '/mis-cartas/5b0f6f7e/qr?tamano=3#imprimir'
  const next = new URLSearchParams(signInPath(path).split('?')[1]).get('next')

  expect(pageAfter(next)).toBe(path)
})

it.each([
  undefined,
  null,
  ['/mis-cartas/nueva'],
  '',
  'mis-cartas/nueva',
  'https://example.com/',
  '//example.com/',
  '/\\example.com/',
  '/\t/example.com/',
  'javascript:alert(1)',
])('never leaves the site for %j', (next) => {
  expect(pageAfter(next)).toBe('/mis-cartas')
})
