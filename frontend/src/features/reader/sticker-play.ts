/** What a sticker does when someone touches it. */
export type Play = 'beat' | 'fly' | 'spin' | 'swing' | 'hop' | 'wobble'

/** By how a word of its name starts, so that new stickers have one too. The first one wins. */
const PLAYS: [Play, string][] = [
  ['beat', 'coraz|beso|anillo|amor'],
  ['fly', 'mariposa|avion|globo|abeja|colibri|catarina|cohete|fugaz|paloma|pajar|ave|nube|pluma|burbuja'],
  ['swing', 'campana|esfera|bota|candado|farol|bander|pinata|etiqueta|medall|llave|luces|muerdago|cordel|arete'],
  ['hop', 'gato|perro|conejo|panda|zorro|pollito|buho|reno|osito|oso|jengibre|tortuga|ballena|astronauta|ardilla|calaver'],
  ['spin', 'flor|margarita|girasol|estrella|copo|sol|trebol|nomeolvides|pensamiento|amapola|rosa|corona|petalo|disco|galleta|planeta'],
]

export function playOf(sticker: string): Play {
  return PLAYS.find(([, words]) => new RegExp(`(^|-)(${words})`).test(sticker))?.[0] ?? 'wobble'
}

const OUT = 'cubic-bezier(0.2, 0.7, 0.4, 1)'
const IN = 'cubic-bezier(0.6, 0, 0.8, 0.4)'
const SOFT = 'cubic-bezier(0.4, 0, 0.6, 1)'

/** Percentages are shares of the sticker, so that a big one and a small one move alike. */
const MOVES: Record<Play, { frames: Keyframe[]; duration: number; origin?: string }> = {
  beat: {
    duration: 1000,
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'scale(1.24)', offset: 0.14, easing: SOFT },
      { transform: 'scale(0.96)', offset: 0.32, easing: OUT },
      { transform: 'scale(1.16)', offset: 0.48, easing: SOFT },
      { transform: 'scale(0.98)', offset: 0.74, easing: SOFT },
      { transform: 'none' },
    ],
  },
  fly: {
    duration: 1900,
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'translate(24%, -62%) rotate(12deg) scale(1.1)', offset: 0.26, easing: SOFT },
      { transform: 'translate(-34%, -92%) rotate(-14deg) scale(1.14)', offset: 0.55, easing: SOFT },
      { transform: 'translate(-20%, -26%) rotate(-7deg) scale(1.06)', offset: 0.8, easing: SOFT },
      { transform: 'none' },
    ],
  },
  spin: {
    duration: 1100,
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'rotate(-16deg) scale(0.94)', offset: 0.14, easing: SOFT },
      { transform: 'rotate(372deg) scale(1.1)', offset: 0.78, easing: SOFT },
      { transform: 'rotate(360deg)' },
    ],
  },
  swing: {
    duration: 1500,
    origin: '50% 0',
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'rotate(17deg)', offset: 0.13, easing: SOFT },
      { transform: 'rotate(-13deg)', offset: 0.33, easing: SOFT },
      { transform: 'rotate(8deg)', offset: 0.54, easing: SOFT },
      { transform: 'rotate(-4deg)', offset: 0.76, easing: SOFT },
      { transform: 'none' },
    ],
  },
  hop: {
    duration: 1050,
    origin: '50% 100%',
    frames: [
      { transform: 'none', easing: SOFT },
      { transform: 'scale(1.1, 0.86)', offset: 0.13, easing: OUT },
      { transform: 'translateY(-36%) scale(0.95, 1.06)', offset: 0.36, easing: IN },
      { transform: 'scale(1.08, 0.9)', offset: 0.57, easing: OUT },
      { transform: 'translateY(-11%)', offset: 0.74, easing: IN },
      { transform: 'scale(1.03, 0.97)', offset: 0.88, easing: SOFT },
      { transform: 'none' },
    ],
  },
  wobble: {
    duration: 900,
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'scale(1.12, 0.9) rotate(-5deg)', offset: 0.16, easing: SOFT },
      { transform: 'scale(0.94, 1.09) rotate(5deg)', offset: 0.38, easing: SOFT },
      { transform: 'scale(1.05, 0.96) rotate(-3deg)', offset: 0.62, easing: SOFT },
      { transform: 'scale(0.99, 1.02) rotate(1deg)', offset: 0.82, easing: SOFT },
      { transform: 'none' },
    ],
  },
}

/** Moves a sticker once. A second touch while it moves does nothing. */
export function play(sticker: HTMLElement, name: Play): boolean {
  if (sticker.getAnimations?.().some(({ id }) => id === 'play')) return false
  const { frames, duration, origin = '' } = MOVES[name]
  sticker.style.transformOrigin = origin
  sticker.animate?.(frames, { duration, id: 'play' })
  return true
}

const STICK: Keyframe[] = [
  { opacity: 0, scale: 1.7, translate: '0 -14%', easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
  { opacity: 1, scale: 0.93, translate: '0 0', offset: 0.46, easing: OUT },
  { opacity: 1, scale: 1.04, translate: '0 0', offset: 0.7, easing: SOFT },
  { opacity: 1, scale: 1, translate: '0 0' },
]

/**
 * The stickers that are below the screen wait, to be stuck in front of whoever scrolls down to them.
 * Returns how to stop waiting, which leaves all of them in place.
 */
export function stickOnScroll(stickers: Iterable<HTMLElement>): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  const waiting = new Map<Element, Animation>()
  const observer = new IntersectionObserver(
    (entries) => {
      const arrived = entries.filter(({ isIntersecting }) => isIntersecting)
      for (const [order, { target }] of arrived.entries()) {
        const animation = waiting.get(target)
        if (!animation) continue
        animation.effect?.updateTiming({ delay: order * 90 })
        animation.play()
        waiting.delete(target)
        observer.unobserve(target)
      }
    },
    { threshold: 0.4 },
  )
  for (const sticker of stickers) {
    if (sticker.getBoundingClientRect().top < window.innerHeight) continue
    const animation = sticker.animate(STICK, { duration: 520, fill: 'backwards' })
    animation.pause()
    waiting.set(sticker, animation)
    observer.observe(sticker)
  }
  return () => {
    observer.disconnect()
    for (const animation of waiting.values()) animation.cancel()
  }
}
