import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { api } from '@/shared/api'
import { minutesToWait, waitInWords } from '@/shared/text'

export interface Account {
  name: string
  email: string
}

export type Field = 'name' | 'email' | 'password'

/** Why nobody signed in, ready to show. */
export interface Refusal {
  message: string
  fields: Partial<Record<Field, string>>
}

interface Answer {
  data?: { account: Account | null }
  error?: { code?: string; detail?: string; problems?: { path: string; message: string }[] }
  response: Response
}

const PATIENCE_MS = 20_000
const OWNER_KEY = 'micartita:account'

/** Who is using the site. */
export const useAccount = defineStore('account', () => {
  /** Null when nobody has signed in. Undefined while that is not known. */
  const account = shallowRef<Account | null>()
  /** The last account that used this device, also without a connection. Empty after signing out. */
  const owner = ref(readOwner())

  /** Asks who has signed in. It also brings the CSRF cookie, which every write needs. */
  async function load(): Promise<void> {
    const answer = await ask(() => api.GET('/api/session', { signal: patience() }))
    if (answer?.data) remember(answer.data.account)
  }

  /** Spares a request for whoever has never been here: signing in always leaves this cookie. */
  async function loadIfKnown(): Promise<void> {
    if (document.cookie.includes('csrftoken=')) await load()
    else account.value = null
  }

  function signIn(body: { email: string; password: string }): Promise<Refusal | null> {
    return enter(() => api.POST('/api/session', { body, signal: patience() }))
  }

  function signUp(body: { name: string; email: string; password: string }): Promise<Refusal | null> {
    return enter(() => api.POST('/api/accounts', { body, signal: patience() }))
  }

  /** Whether it could be done. */
  async function signOut(): Promise<boolean> {
    const answer = await write(() => api.DELETE('/api/session', { signal: patience() }))
    if (!answer?.data) return false
    remember(null)
    return true
  }

  async function enter(request: () => Promise<Answer>): Promise<Refusal | null> {
    const answer = await write(request)
    if (!answer) return refusal('No hay conexión. Intenta otra vez cuando vuelva el internet.')
    if (answer.data?.account) {
      remember(answer.data.account)
      return null
    }
    const { error, response } = answer
    if (response.status === 429) {
      const wait = waitInWords(minutesToWait(response))
      return refusal(`Fueron muchos intentos. Prueba otra vez en ${wait}.`)
    }
    if (!error?.detail || response.status >= 500) {
      return refusal('No pudimos responder. Intenta otra vez en un momento.')
    }
    if (error.code === 'email_taken') return refusal('', { email: error.detail })
    if (error.code === 'invalid_account') return refusal('', toFields(error.problems ?? []))
    return refusal(error.detail)
  }

  /** A page that stayed open for long may have lost its CSRF cookie. Then it gets another one. */
  async function write(request: () => Promise<Answer>): Promise<Answer | null> {
    const answer = await ask(request)
    if (answer?.error?.code !== 'csrf_failed') return answer
    await load()
    return ask(request)
  }

  function remember(who: Account | null) {
    account.value = who
    owner.value = who?.email ?? ''
    keepOwner(owner.value)
  }

  return { account, owner, load, loadIfKnown, signIn, signUp, signOut }
})

async function ask(request: () => Promise<Answer>): Promise<Answer | null> {
  try {
    return await request()
  } catch {
    return null // Without a connection, or it took too long.
  }
}

function patience(): AbortSignal {
  return AbortSignal.timeout(PATIENCE_MS)
}

function refusal(message: string, fields: Refusal['fields'] = {}): Refusal {
  return { message, fields }
}

function toFields(problems: { path: string; message: string }[]): Refusal['fields'] {
  const fields: Record<string, string> = {}
  for (const { path, message } of problems) {
    fields[path] = fields[path] ? `${fields[path]} ${message}` : message
  }
  return fields
}

// The device may not let the page keep anything, and that must not stop anyone.
function readOwner(): string {
  try {
    return window.localStorage.getItem(OWNER_KEY) ?? ''
  } catch {
    return ''
  }
}

function keepOwner(owner: string) {
  try {
    if (owner) window.localStorage.setItem(OWNER_KEY, owner)
    else window.localStorage.removeItem(OWNER_KEY)
  } catch {
    // Without it, a draft that was not sent waits until the page knows who is writing.
  }
}
