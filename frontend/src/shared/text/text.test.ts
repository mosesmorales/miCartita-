import { expect, it } from 'vitest'
import { minutesToWait, waitInWords } from '.'

const answer = (seconds?: string) => new Response(null, { headers: seconds ? { 'Retry-After': seconds } : {} })

it.each([
  ['1', 'un minuto'],
  ['61', '2 minutos'],
  ['3600', 'una hora'],
  ['3601', '2 horas'],
  [undefined, 'un minuto'],
])('after %s seconds says to wait %s', (seconds, words) => {
  expect(waitInWords(minutesToWait(answer(seconds)))).toBe(words)
})
