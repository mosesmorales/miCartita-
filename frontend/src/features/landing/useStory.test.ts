import { effectScope, watch, type EffectScope } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useStory } from './useStory'

let scope: EffectScope
const seen: string[] = []

beforeEach(() => {
  vi.useFakeTimers()
  scope = effectScope()
  seen.length = 0
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})

function start(calm = false) {
  return scope.run(() => {
    const story = useStory(calm)
    watch(story.pose, (pose) => seen.push(pose), { flush: 'sync' })
    return story
  })!
}

it('goes through everything that happens to the letter, forward and back', () => {
  const { goTo } = start()

  goTo('delivered')
  vi.runAllTimers()
  expect(seen).toEqual(['written', 'decorated', 'folded', 'inside', 'sealed', 'delivered'])

  seen.length = 0
  goTo('written')
  vi.runAllTimers()
  expect(seen).toEqual(['sealed', 'inside', 'folded', 'decorated', 'written'])
})

it('turns around halfway when the reader does', () => {
  const { goTo } = start()

  goTo('sealed')
  vi.advanceTimersByTime(400)
  expect(seen.at(-1)).toBe('folded')
  goTo('written')
  vi.runAllTimers()

  expect(seen).toEqual(['written', 'decorated', 'folded', 'decorated', 'written'])
})

it('shows only the finished scenes to whoever prefers less motion', () => {
  const { goTo } = start(true)

  goTo('sealed')

  expect(seen).toEqual(['sealed'])
})
