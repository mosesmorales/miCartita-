import { beforeEach, expect, it } from 'vitest'
import { exampleLetters } from '@/shared/contracts'
import { createDeviceBackup, NEW_LETTER } from './device-backup'

beforeEach(() => localStorage.clear())

it('does not show to an account what another one left on the same device', () => {
  const backup = { letter: exampleLetters[0]!, basedOn: null, pendingPhotos: [] }
  const ana = createDeviceBackup('ana@example.com')
  const beto = createDeviceBackup('beto@example.com')

  ana.write(NEW_LETTER, backup)
  expect(beto.read(NEW_LETTER)).toBeNull()

  beto.remove(NEW_LETTER)
  expect(ana.read(NEW_LETTER)).toEqual(backup)
})
