/** What a sticker does when someone touches it. */
export type Play =
  | 'beat' | 'fly' | 'spin' | 'swing' | 'hop' | 'sway' | 'flicker' | 'swim' | 'roll' | 'tip' | 'shake' | 'wobble'

/** By how a word starts, so that new stickers have one too. `\b` ends the word. The first one wins. */
const PLAYS = Object.entries({
  beat: 'coraz beso anillo amor labios',
  fly: 'mariposa avion globo abeja colibri catarina cohete estrella-fugaz paloma pajar ave\\b nube pluma burbuja libelula gaviota petirrojo ciguena loro grulla ovni angel cupido luciernaga\\b cometa',
  swing: 'campana esfera bota\\b botas candado farol bander pinata etiqueta medall llave luces muerdago cordel arete movil atrapa calcetin relicario letrero ancla',
  hop: 'gat perr conejo panda zorr pollito buho reno oso osito jengibre tortuga ballena astronauta ardilla calaver rana\\b caracol gnomo pinguino unicornio marciano xolo alebrije hamster raton cerdito vaca ovej koala mapache erizo elefant leon perezoso mono\\b oruga gallo pareja muneco kokeshi novios espanta cascanueces santa\\b catrina',
  spin: 'flor margarita girasol estrella copo sol\\b trebol nomeolvides pensamiento amapola rosa corona petalo disco galleta planeta timon brujula vinilo dona azulejo mosaico plato\\b ovillo sombrilla paraguas',
  sway: 'hoja peonia lavanda helecho eucalipto diente cosmos anemona violeta campanilla espigas seta ginkgo ram mimosa magnolia tulipan hongo hortensia palmera coral acebo rosal monte\\b cempasuchil cactus arbol pino\\b alcatraz alcatraces maceta nochebuena zanahoria abanico',
  flicker: 'vela\\b velas candel fogata foco lampara rayo faro\\b luciernagas frasco-luciernagas constelacion eclipse luna fases perla arcoiris televisor',
  swim: 'pulpo delfin caballito cangrejo medusa sirena pez pesc koi\\b ajolote barco barquito velero submarino foca pato\\b patito cisne salvavidas tabla',
  roll: 'tren\\b combi bicicleta auto\\b trineo patin carretilla carriola teleferico esqui avioneta',
  tip: 'taza cafe capuchino frappe te\\b tetera regadera jarr malteada licuado copa\\b copas botella termo ponche agua\\b vaso biberon',
  shake: 'maraca sonaja pandereta tambor regalo paquete radio bocina telefono camar maquina reloj guitarra trompeta violin gramofono loteria cassette maleta semillas',
  // These are named after something else, and stay what they are: a little house for birds is a house.
  wobble: 'casita castillo caja tarro frasco cesta canasta lentes pan\\b camino gorro grano arco cruz',
}).map(([name, words]) => [name as Play, new RegExp(`^(${words.split(' ').join('|')})`)] as const)

/** In Spanish the thing comes first and what it is like comes later, so the first known word decides. */
export function playOf(sticker: string): Play {
  const words = sticker.split('-')
  for (const index of words.keys()) {
    const known = PLAYS.find(([, start]) => start.test(words.slice(index).join('-')))
    if (known) return known[0]
  }
  return 'wobble'
}

/** Most drawings that go somewhere, or pour, look to the left. These look to the right. */
const LOOKS_RIGHT = /^(bicicleta|tren-dulce|trineo|patin|auto\b|pato\b|patito|tetera)/

const OUT = 'cubic-bezier(0.2, 0.7, 0.4, 1)'
const IN = 'cubic-bezier(0.6, 0, 0.8, 0.4)'
const SOFT = 'cubic-bezier(0.4, 0, 0.6, 1)'

/** 1 is to the right and -1 to the left. */
type Side = 1 | -1

/** Goes through some places, each with how far ahead, how low, how turned and when, and comes back. */
function path(...places: [ahead: number, down: number, turn: number, offset: number][]) {
  return (side: Side): Keyframe[] => [
    { transform: 'none', easing: SOFT },
    ...places.map(([ahead, down, turn, offset]) => ({
      transform: `translate(${ahead * side}%, ${down}%) rotate(${turn * side}deg)`,
      offset,
      easing: SOFT,
    })),
    { transform: 'none' },
  ]
}

/** Percentages are shares of the sticker, so that a big one and a small one move alike. */
const MOVES: Record<
  Play,
  { frames: Keyframe[] | ((side: Side) => Keyframe[]); duration: number; origin?: string }
> = {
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
  sway: {
    duration: 1600,
    origin: '50% 100%',
    frames: [
      { transform: 'none', easing: OUT },
      { transform: 'rotate(10deg) skewX(-4deg)', offset: 0.16, easing: SOFT },
      { transform: 'rotate(-8deg) skewX(3deg)', offset: 0.38, easing: SOFT },
      { transform: 'rotate(5deg) skewX(-2deg)', offset: 0.6, easing: SOFT },
      { transform: 'rotate(-2deg)', offset: 0.8, easing: SOFT },
      { transform: 'none' },
    ],
  },
  flicker: {
    duration: 1300,
    frames: [
      { transform: 'none', opacity: 1, easing: OUT },
      { transform: 'scale(1.1)', opacity: 0.78, offset: 0.12, easing: SOFT },
      { transform: 'scale(1.16)', opacity: 1, offset: 0.3, easing: SOFT },
      { transform: 'scale(1.1)', opacity: 0.86, offset: 0.46, easing: SOFT },
      { transform: 'scale(1.14)', opacity: 1, offset: 0.66, easing: SOFT },
      { transform: 'none', opacity: 1 },
    ],
  },
  swim: {
    duration: 2000,
    frames: path([12, -7, -8, 0.2], [20, 4, 7, 0.4], [2, -6, -6, 0.62], [-8, 3, 5, 0.82]),
  },
  roll: {
    duration: 1700,
    frames: path([-7, 0, 2, 0.14], [12, -4, -3, 0.32], [24, 0, 1.5, 0.5], [10, -3, -1.5, 0.74]),
  },
  tip: {
    duration: 1500,
    origin: '50% 90%',
    frames: path([0, -10, 4, 0.18], [0, -12, 24, 0.42], [0, -12, 21, 0.6], [0, 1, -3, 0.86]),
  },
  shake: {
    duration: 900,
    frames: [
      { transform: 'none', easing: OUT },
      ...[-9, 9, -8, 8, -6, 5, -3].map((turn, index) => ({
        transform: `rotate(${turn}deg) scale(1.06)`,
        offset: 0.1 + index * 0.11,
        easing: SOFT,
      })),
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
export function play(image: HTMLElement, sticker: string): boolean {
  if (image.getAnimations?.().some(({ id }) => id === 'play')) return false
  const { frames, duration, origin = '' } = MOVES[playOf(sticker)]
  image.style.transformOrigin = origin
  const side = LOOKS_RIGHT.test(sticker) ? 1 : -1
  image.animate?.(typeof frames === 'function' ? frames(side) : frames, { duration, id: 'play' })
  return true
}

const PRESS: Keyframe[] = [
  { scale: 1, translate: '0 0', easing: OUT },
  { scale: 1.24, translate: '0 -9%', offset: 0.32, easing: IN },
  { scale: 0.93, translate: '0 0', offset: 0.6, easing: OUT },
  { scale: 1.04, translate: '0 0', offset: 0.8, easing: SOFT },
  { scale: 1, translate: '0 0' },
]

/**
 * The stickers below the screen were put on the letter when nobody was looking, so they are pressed
 * again in front of whoever scrolls down to them. They are always visible: a browser that never says
 * that they arrived, a print or a picture of the whole page must not lose any.
 *
 * Returns how to stop watching.
 */
export function pressOnScroll(stickers: Iterable<HTMLElement>): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  const observer = new IntersectionObserver(
    (entries) => {
      const arrived = entries.filter(({ isIntersecting }) => isIntersecting)
      for (const [order, { target }] of arrived.entries()) {
        target.animate(PRESS, { duration: 640, delay: order * 90 })
        observer.unobserve(target)
      }
    },
    { threshold: 0.4 },
  )
  for (const sticker of stickers) {
    if (sticker.getBoundingClientRect().top >= window.innerHeight) observer.observe(sticker)
  }
  return () => observer.disconnect()
}
