import { describe, expect, it } from 'vitest'
import { getLatestThemes } from '@/shared/themes'
import { fitsOccasion, occasions } from './occasions'

const ids: string[] = getLatestThemes().map(({ theme }) => theme.id)

describe('occasions', () => {
  it('finds every paper under at least one of them', () => {
    const lost = ids.filter((id) => !occasions.some((occasion) => fitsOccasion(id, occasion)))

    expect(lost).toEqual([])
  })

  it.each(occasions)('%s has papers to choose from', (occasion) => {
    expect(ids.filter((id) => fitsOccasion(id, occasion)).length).toBeGreaterThan(1)
  })

  it('leaves none out without an occasion', () => {
    expect(ids.every((id) => fitsOccasion(id, null))).toBe(true)
  })
})
