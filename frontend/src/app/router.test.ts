import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from './router'

describe('routes', () => {
  const router = createRouter({ history: createMemoryHistory(), routes })

  it.each([
    ['/', 'home'],
    ['/c/prueba', 'letter'],
    ['/una/ruta/que/no/existe', 'not-found'],
  ])('%s opens the page "%s"', (path, name) => {
    expect(router.resolve(path).name).toBe(name)
  })
})
