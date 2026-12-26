/** Where the tests run, and how printed links map to that place. */

const DEFAULT_PUBLIC_BASE_URL = 'https://micartita.vercel.app'
const LOCAL_HOSTS = ['localhost', '127.0.0.1']

type Env = Record<string, string | undefined>

export interface Target {
  /** Origin under test, such as a preview deployment. */
  testedOrigin: string
  /** Origin printed inside every QR. It is always production. */
  publicOrigin: string
  /** Test user that creates the letters. */
  admin: { username: string; password: string }
  /** Opens a protected preview. A local server does not need it. */
  bypassSecret: string | null
}

/**
 * Reads the target from the environment and names every variable that is missing.
 *
 * The tests create and publish letters, so they refuse to run against production.
 */
export function readTarget(env: Env = process.env): Target {
  const isLocal =
    URL.canParse(env.E2E_BASE_URL ?? '') &&
    LOCAL_HOSTS.includes(new URL(env.E2E_BASE_URL!).hostname)
  const required = ['E2E_BASE_URL', 'E2E_ADMIN_USERNAME', 'E2E_ADMIN_PASSWORD']
  if (!isLocal) required.push('VERCEL_AUTOMATION_BYPASS_SECRET')

  const missing = required.filter((name) => !env[name])
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. See e2e/README.md.`)
  }

  const testedOrigin = toOrigin(env.E2E_BASE_URL!, 'E2E_BASE_URL')
  const publicOrigin = toOrigin(
    env.VITE_PUBLIC_BASE_URL || DEFAULT_PUBLIC_BASE_URL,
    'VITE_PUBLIC_BASE_URL',
  )
  if (testedOrigin === publicOrigin || testedOrigin === DEFAULT_PUBLIC_BASE_URL) {
    throw new Error('These tests write letters. They cannot run against production.')
  }

  return {
    testedOrigin,
    publicOrigin,
    admin: { username: env.E2E_ADMIN_USERNAME!, password: env.E2E_ADMIN_PASSWORD! },
    bypassSecret: isLocal ? null : env.VERCEL_AUTOMATION_BYPASS_SECRET!,
  }
}

/**
 * Translates the link read from a QR into the same page on the tested origin.
 *
 * A QR always carries the production address, even when a preview draws it. The
 * letter only exists in the preview, so the test checks the printed origin and
 * then opens the same path on the origin under test.
 */
export function toTestedUrl(
  printedUrl: string,
  { testedOrigin, publicOrigin }: Pick<Target, 'testedOrigin' | 'publicOrigin'>,
): string {
  const printed = new URL(printedUrl)
  if (printed.origin !== publicOrigin) {
    throw new Error(`The QR points to ${printed.origin} instead of ${publicOrigin}.`)
  }
  return new URL(printed.pathname + printed.search + printed.hash, testedOrigin).href
}

function toOrigin(value: string, variable: string): string {
  if (!URL.canParse(value)) throw new Error(`${variable} is not a valid URL.`)
  return new URL(value).origin
}
