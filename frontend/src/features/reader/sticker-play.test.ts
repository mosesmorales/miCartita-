import { afterEach, describe, expect, it, vi } from 'vitest'
import { play, playOf, stickOnScroll } from './sticker-play'

afterEach(() => vi.unstubAllGlobals())

describe('playOf', () => {
  it.each([
    ['corazones-bordados', 'beat'],
    ['avion-papel', 'fly'],
    ['estrella-fugaz', 'fly'],
    ['estrella-mar', 'spin'],
    ['campanas', 'swing'],
    ['llave', 'swing'],
    ['ballena', 'hop'],
    ['lavanda', 'wobble'],
  ])('%s: %s', (sticker, name) => {
    expect(playOf(sticker)).toBe(name)
  })
})

function box(top: number) {
  const element = document.createElement('div')
  const animation = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn(), effect: { updateTiming: vi.fn() } }
  element.getBoundingClientRect = () => ({ top }) as DOMRect
  element.animate = vi.fn(() => animation as unknown as Animation)
  return { element, animation }
}

describe('play', () => {
  it('does not start again while the sticker moves', () => {
    const { element } = box(0)
    element.getAnimations = () => []
    expect(play(element, 'hop')).toBe(true)

    element.getAnimations = () => [{ id: 'play' } as Animation]
    expect(play(element, 'hop')).toBe(false)
    expect(element.animate).toHaveBeenCalledTimes(1)
  })
})

describe('stickOnScroll', () => {
  let arrive: (...targets: Element[]) => void
  function stubObserver() {
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) {
        arrive = (...targets) =>
          callback(
            targets.map((target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry),
            this as unknown as IntersectionObserver,
          )
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    })
  }

  it('keeps for later only what is below the screen, and sticks it on arrival', () => {
    stubObserver()
    const seen = box(100)
    const below = box(5000)
    stickOnScroll([seen.element, below.element])
    expect(seen.element.animate).not.toHaveBeenCalled()
    expect(below.animation.pause).toHaveBeenCalled()

    arrive(below.element)
    expect(below.animation.play).toHaveBeenCalledTimes(1)
  })

  it('leaves every sticker in its place when it stops', () => {
    stubObserver()
    const below = box(5000)
    stickOnScroll([below.element])()

    expect(below.animation.cancel).toHaveBeenCalled()
  })

  it('hides nothing in a browser that cannot tell when they arrive', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const below = box(5000)
    stickOnScroll([below.element])

    expect(below.element.animate).not.toHaveBeenCalled()
  })
})
