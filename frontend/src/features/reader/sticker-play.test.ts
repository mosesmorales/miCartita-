import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { play, playOf, pressOnScroll } from './sticker-play'

afterEach(() => vi.unstubAllGlobals())

describe('playOf', () => {
  it.each([
    ['corazones-bordados', 'beat'],
    ['avion-papel', 'fly'],
    ['campanas', 'swing'],
    ['campanilla', 'sway'],
    ['gatito-caja', 'hop'],
    ['faro', 'flicker'],
    ['farol', 'swing'],
    ['velas-cumple', 'flicker'],
    ['velero', 'swim'],
    ['tren-dulce', 'roll'],
    ['taza-cafe', 'tip'],
    ['tetera', 'tip'],
    ['telescopio', 'wobble'],
    ['maracas', 'shake'],
    ['libro-cafe', 'tip'],
  ])('%s: %s', (sticker, name) => {
    expect(playOf(sticker)).toBe(name)
  })

  it.each([
    ['casita-perro', 'wobble'],
    ['oveja', 'hop'],
    ['ovejita-nube', 'hop'],
    ['nube-luna', 'fly'],
    ['luna-dormida', 'flicker'],
    ['estrella-fugaz', 'fly'],
    ['gorro-santa', 'wobble'],
    ['copalero', 'wobble'],
  ])('goes by what %s is, and not by what it is like', (sticker, name) => {
    expect(playOf(sticker)).toBe(name)
  })
})

function box(top: number) {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => ({ top }) as DOMRect
  element.animate = vi.fn<Element['animate']>()
  return element
}

describe('play', () => {
  it('does not start again while the sticker moves', () => {
    const sticker = box(0)
    sticker.getAnimations = () => []
    expect(play(sticker, 'gato')).toBe(true)

    sticker.getAnimations = () => [{ id: 'play' } as Animation]
    expect(play(sticker, 'gato')).toBe(false)
    expect(sticker.animate).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['bicicleta', 'translate(24%, 0%)'],
    ['combi', 'translate(24%, 0%)'],
    ['tren', 'translate(-24%, 0%)'],
    ['tetera', 'rotate(24deg)'],
    ['regadera', 'rotate(-24deg)'],
  ])('%s moves to the side it looks to', (sticker, move) => {
    const image = box(0)
    play(image, sticker)
    const [frames] = vi.mocked(image.animate).mock.calls[0]
    expect(JSON.stringify(frames)).toContain(move)
  })
})

describe('pressOnScroll', () => {
  const watched = new Set<Element>()
  let arrive: (target: Element) => void

  beforeEach(() => {
    watched.clear()
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) {
        arrive = (target) =>
          callback(
            [{ target, isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          )
      }
      observe = (target: Element) => watched.add(target)
      unobserve = (target: Element) => watched.delete(target)
      disconnect = () => watched.clear()
    })
  })

  it('presses once what was below the screen, when it arrives', () => {
    const seen = box(100)
    const below = box(5000)
    pressOnScroll([seen, below])
    expect([...watched]).toEqual([below])

    arrive(below)
    expect(below.animate).toHaveBeenCalledTimes(1)
    expect(watched.size).toBe(0)
  })

  it('never hides a sticker, because it may never arrive', () => {
    const below = box(5000)
    pressOnScroll([below])
    // Nothing touches it while it is out of sight.
    expect(below.animate).not.toHaveBeenCalled()

    arrive(below)
    const frames = vi.mocked(below.animate).mock.calls[0]![0] as Keyframe[]
    expect(frames.every((frame) => !('opacity' in frame))).toBe(true)
  })

  it('stops watching when the letter leaves', () => {
    pressOnScroll([box(5000)])()

    expect(watched.size).toBe(0)
  })
})
