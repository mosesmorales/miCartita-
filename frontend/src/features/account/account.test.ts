import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/api'
import { useAccount } from './account'

vi.mock('@/shared/api', () => ({ api: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() } }))

const ana = { name: 'Ana', email: 'ana@example.com' }
const details = { email: ana.email, password: 'una clave inventada' }

type Method = 'GET' | 'POST' | 'DELETE'

function answer(method: Method, status: number, body: unknown, headers?: HeadersInit) {
  vi.mocked(api[method] as (...args: unknown[]) => unknown).mockResolvedValueOnce({
    ...(status < 400 ? { data: body } : { error: body }),
    response: new Response(null, { status, headers }),
  })
}

const problem = (code: string, detail: string, problems: unknown[] = []) => ({ code, detail, problems })

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  document.cookie = 'csrftoken=; max-age=0'
  setActivePinia(createPinia())
})

describe('who is using the site', () => {
  it('remembers on this device whose drafts are the ones it keeps', async () => {
    answer('POST', 200, { account: ana })
    const store = useAccount()

    expect(await store.signIn(details)).toBeNull()
    expect(store.account).toEqual(ana)

    setActivePinia(createPinia())
    expect(useAccount().owner).toBe(ana.email)
    expect(useAccount().account).toBeUndefined()
  })

  it('forgets it after signing out, but not when that failed', async () => {
    answer('POST', 200, { account: ana })
    const store = useAccount()
    await store.signIn(details)

    vi.mocked(api.DELETE).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await store.signOut()).toBe(false)
    expect(store.account).toEqual(ana)

    answer('DELETE', 200, { account: null })
    expect(await store.signOut()).toBe(true)
    expect(store.account).toBeNull()
    expect(localStorage).toHaveLength(0)
  })

  it('keeps the owner of the drafts when the site does not answer', async () => {
    localStorage.setItem('micartita:account', ana.email)
    vi.mocked(api.GET).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const store = useAccount()

    await store.load()

    expect(store.owner).toBe(ana.email)
    expect(store.account).toBeUndefined()
  })

  it('does not ask for whoever has never signed in', async () => {
    const store = useAccount()

    await store.loadIfKnown()
    expect(api.GET).not.toHaveBeenCalled()
    expect(store.account).toBeNull()

    document.cookie = 'csrftoken=abc'
    answer('GET', 200, { account: ana })
    await store.loadIfKnown()
    expect(store.account).toEqual(ana)
  })
})

describe('why it could not be done', () => {
  it.each([
    [403, problem('wrong_credentials', 'Ese correo y esa contraseña no van juntos.'), 'Ese correo y esa contraseña no van juntos.'],
    [500, problem('server_error', 'Algo falló.'), 'No pudimos responder. Intenta otra vez en un momento.'],
    [502, undefined, 'No pudimos responder. Intenta otra vez en un momento.'],
  ])('with a %i', async (status, body, message) => {
    answer('POST', status, body)

    expect(await useAccount().signIn(details)).toEqual({ message, fields: {} })
  })

  it('with too many attempts', async () => {
    answer('POST', 429, problem('too_many_attempts', 'Espera.'), { 'Retry-After': '541' })

    const refusal = await useAccount().signIn(details)

    expect(refusal?.message).toBe('Fueron muchos intentos. Prueba otra vez en 10 minutos.')
  })

  it('without a connection', async () => {
    vi.mocked(api.POST).mockRejectedValueOnce(new TypeError('Failed to fetch'))

    expect((await useAccount().signIn(details))?.message).toContain('No hay conexión')
  })

  it('next to the field to correct', async () => {
    const store = useAccount()

    answer('POST', 409, problem('email_taken', 'Ese correo ya tiene una cuenta.'))
    expect(await store.signUp({ name: 'Ana', ...details })).toEqual({
      message: '',
      fields: { email: 'Ese correo ya tiene una cuenta.' },
    })

    answer('POST', 422, problem('invalid_account', 'Revisa tus datos.', [
      { path: 'password', message: 'Es muy corta.' },
      { path: 'password', message: 'Es muy común.' },
    ]))
    expect(await store.signUp({ name: 'Ana', ...details })).toEqual({
      message: '',
      fields: { password: 'Es muy corta. Es muy común.' },
    })
  })
})

it('gets another CSRF cookie when the page lost it, and tries once more', async () => {
  answer('POST', 403, problem('csrf_failed', 'Recarga la página.'))
  answer('GET', 200, { account: null })
  answer('POST', 200, { account: ana })

  expect(await useAccount().signIn(details)).toBeNull()
  expect(api.POST).toHaveBeenCalledTimes(2)
})
