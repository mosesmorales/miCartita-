const HOME = '/mis-cartas'

/** The page to sign in, which comes back to this one. */
export function signInPath(next: string = HOME): string {
  return `/entrar?${new URLSearchParams({ next })}`
}

/** Where to go after signing in. Anyone can write the address, so it only leads inside the site. */
export function pageAfter(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return HOME
  const { origin } = window.location
  if (!URL.canParse(next, origin)) return HOME
  const url = new URL(next, origin)
  return url.origin === origin ? url.pathname + url.search + url.hash : HOME
}
