import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { exampleLetters, examplePhotoUrl } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'
import LetterReveal from './LetterReveal.vue'

const letter = exampleLetters[0]!

function reveal(props = {}) {
  const theme = getTheme(letter.theme.id, letter.theme.version)
  return mount(LetterReveal, {
    props: { letter, theme, photoUrl: examplePhotoUrl, ...props },
    attachTo: document.body,
  })
}

type Reveal = ReturnType<typeof reveal>

const button = (page: Reveal, name: string) =>
  page.findAll('button').find((candidate) => candidate.text() === name)
const seal = (page: Reveal) => button(page, 'Toca el sello para abrir la carta')
const skip = (page: Reveal) => button(page, 'Saltar')
// jsdom does not know inert, so Vue writes it as text.
const isOpen = (page: Reveal) => page.get('article').attributes('inert') !== 'true'

async function pass(ms: number) {
  vi.advanceTimersByTime(ms)
  await nextTick()
  await nextTick()
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('LetterReveal', () => {
  it('waits with the envelope closed, and the letter out of reach', async () => {
    const page = reveal()
    await pass(60_000)

    expect(seal(page)).toBeDefined()
    expect(isOpen(page)).toBe(false)
    expect(page.emitted('opened')).toBeUndefined()
  })

  it('opens in 3 to 4 seconds and leaves only the letter, ready to be read', async () => {
    const page = reveal()
    await seal(page)!.trigger('click')

    await pass(3000)
    expect(isOpen(page)).toBe(false)

    await pass(1000)
    expect(isOpen(page)).toBe(true)
    expect(page.findAll('button')).toHaveLength(0)
    expect(page.emitted('opened')).toHaveLength(1)
    expect(document.activeElement).toBe(page.get('article').element)
    // The copies that made the folds are gone: the text is there only once.
    expect(page.findAll('p')).toHaveLength(letter.elements.filter((e) => e.type === 'text').length)
  })

  it('can be skipped, but not by tapping the seal twice', async () => {
    const page = reveal()
    await seal(page)!.trigger('click')

    await pass(200)
    await skip(page)!.trigger('click')
    expect(isOpen(page)).toBe(false)

    await pass(800)
    await skip(page)!.trigger('click')
    await nextTick()
    expect(isOpen(page)).toBe(true)

    await pass(10_000)
    expect(page.emitted('opened')).toHaveLength(1)
  })

  it('fades instead of moving for those who ask for less motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const page = reveal()
    await seal(page)!.trigger('click')

    expect(page.find('.opening').exists()).toBe(false)
    await pass(1000)
    expect(isOpen(page)).toBe(true)
  })

  it('starts on its own after the password', async () => {
    const page = reveal({ openNow: true })
    await pass(4000)

    expect(isOpen(page)).toBe(true)
  })

  it.each([
    [0.6, 0],
    [1.4, 1],
    [2, 2],
    [6, 3],
  ])('folds a sheet of ratio %d with %i flaps', (sheetRatio, flaps) => {
    const page = reveal({ letter: { ...letter, sheetRatio } })

    expect(page.findAll('.folded .blank')).toHaveLength(flaps)
  })

  it('stops the clock when someone leaves in the middle', async () => {
    const page = reveal()
    await seal(page)!.trigger('click')
    page.unmount()
    await pass(5000)

    expect(page.emitted('opened')).toBeUndefined()
  })
})
