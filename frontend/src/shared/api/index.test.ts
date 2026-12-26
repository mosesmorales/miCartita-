import { afterEach, expect, it, vi } from 'vitest'
import { api } from '.'

afterEach(() => {
  document.cookie = 'csrftoken=; max-age=0'
  vi.unstubAllGlobals()
})

function captureRequests() {
  const requests: Request[] = []
  vi.stubGlobal('fetch', async (request: Request) => {
    requests.push(request)
    return Response.json({})
  })
  return requests
}

it('calls the API of the same site', async () => {
  const requests = captureRequests()

  await api.GET('/api/health', { fetch })

  expect(requests[0]?.url).toBe(`${window.location.origin}/api/health`)
  expect(requests[0]?.headers.has('X-CSRFToken')).toBe(false)
})

it('repeats the CSRF cookie of Django in every write', async () => {
  const requests = captureRequests()
  document.cookie = 'csrftoken=made-up-token'

  // There are no routes that write yet, so the types do not know any.
  await api.request('post', '/api/health' as never, { fetch } as never)

  expect(requests[0]?.headers.get('X-CSRFToken')).toBe('made-up-token')
})
