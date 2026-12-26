/** How long to wait before trying again, in words. */
export function waitInWords(minutes: number): string {
  const hours = Math.ceil(minutes / 60)
  if (minutes < 60) return minutes === 1 ? 'un minuto' : `${minutes} minutos`
  return hours === 1 ? 'una hora' : `${hours} horas`
}

/** Rounded up, so that nobody comes back too early. */
export function minutesToWait(response: Response): number {
  return Math.ceil((Number(response.headers.get('Retry-After')) || 60) / 60)
}
