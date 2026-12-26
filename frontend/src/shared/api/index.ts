import createClient, { type Middleware } from 'openapi-fetch'
import type { components, paths } from './schema.generated'

export type ApiError = components['schemas']['ApiError']

// Django accepts a write only when this header repeats the value of its cookie.
const csrf: Middleware = {
  onRequest({ request }) {
    if (request.method === 'GET') return undefined
    const token = /(?:^|; )csrftoken=([^;]*)/.exec(document.cookie)?.[1]
    if (token) request.headers.set('X-CSRFToken', token)
    return request
  },
}

/** Every route of contracts/openapi.json, with its types: `api.GET('/api/health')`. */
export const api = createClient<paths>({ baseUrl: window.location.origin })
api.use(csrf)
