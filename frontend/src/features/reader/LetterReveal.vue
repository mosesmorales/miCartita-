<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'
import EnvelopeStage from './EnvelopeStage.vue'
import FoldedSheet from './opening/FoldedSheet.vue'
import { foldOf } from './opening/folds'
import RolledSheet from './opening/RolledSheet.vue'
import MoteBurst from './scene/MoteBurst.vue'
import { sceneOf } from './scene/scenes'
import { play, playOf, pressOnScroll } from './sticker-play'

const props = defineProps<{
  letter: Letter
  theme: ThemeKit
  /** Address of a photo, as in LetterCanvas. */
  photoUrl: (photoId: string) => string | undefined
  /** Height of the desk while the envelope is on it, 100svh when missing. The letter may be taller. */
  stageHeight?: string
  /** The page around it already has the color of the desk. */
  plain?: boolean
  /** Opens without waiting for a touch, for someone who has just written the password. */
  openNow?: boolean
}>()

const emit = defineEmits<{
  /** The letter is open and can be read, also when the animation was skipped. */
  opened: []
}>()

const OPENING_MS = 3400
/** For those who ask for less motion: the envelope fades away and leaves the letter. */
const FADING_MS = 700
/** Many people tap twice. The second tap must not skip what the first one started. */
const DOUBLE_TAP_MS = 500

/** Bursts that are kept on the letter. An old one is over, and shows nothing. */
const MOST_SPARKS = 4

/** Thickness of a rolled letter, as a share of its width. */
const ROLL = 0.13

const phase = ref<'sealed' | 'opening' | 'fading' | 'open'>('sealed')
const isSkipped = ref(false)
const stage = useTemplateRef('stage')
const sheet = useTemplateRef('sheet')

const scene = computed(() => sceneOf(props.theme.theme))
const fold = computed(() => foldOf(scene.value.opening, props.letter.sheetRatio))
const isPacked = computed(() => phase.value === 'sealed' || phase.value === 'opening')

const packet = ref({ scale: 0.5, inside: 0, out: 0 })

const look = computed(() => {
  const { theme, textureUrl } = props.theme
  const { panels, base, up, down } = fold.value
  return {
    '--ratio': props.letter.sheetRatio,
    '--panels': panels,
    '--base': base,
    '--shown': up + down + 1,
    '--roll': `calc(var(--sheet-w) * ${ROLL})`,
    '--paper': `url("${textureUrl}") 0 0 / 88%, ${theme.paper.color}`,
    '--scale': packet.value.scale,
    '--inside': `${packet.value.inside}px`,
    '--out': `${packet.value.out}px`,
  }
})

/** Measures how to go from the place where the letter is read to the inside of the envelope. */
function tuck() {
  const envelope = stage.value?.envelope
  if (!envelope || !sheet.value?.offsetHeight) return
  const { offsetTop, offsetWidth, offsetHeight } = sheet.value
  const isRolled = scene.value.opening === 'scroll'
  const height = isRolled ? offsetWidth * ROLL : offsetHeight / fold.value.panels
  const scale = 0.94 * Math.min(envelope.offsetWidth / offsetWidth, envelope.offsetHeight / height)
  // From the top of the sheet to the top of what comes out, once it is that small.
  const above = fold.value.base * height * scale
  const inside = envelope.offsetTop + (envelope.offsetHeight - height * scale) / 2
  const out = Math.max(8, envelope.offsetTop - height * scale * (isRolled ? 1.7 : 0.85))
  packet.value = { scale, inside: inside - above - offsetTop, out: Math.min(inside, out) - above - offsetTop }
}

let resizes: ResizeObserver | undefined
let timer: number | undefined
let startedAt = 0
let stopWatching: (() => void) | undefined

onMounted(() => {
  tuck()
  if (typeof ResizeObserver !== 'undefined') {
    resizes = new ResizeObserver(tuck)
    resizes.observe(sheet.value!)
    resizes.observe(stage.value!.envelope!)
  }
  if (props.openNow) open()
})

onBeforeUnmount(() => {
  resizes?.disconnect()
  stopWatching?.()
  window.clearTimeout(timer)
})

function wantsCalm(): boolean {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

function open() {
  const calm = wantsCalm()
  phase.value = calm ? 'fading' : 'opening'
  startedAt = performance.now()
  timer = window.setTimeout(finish, calm ? FADING_MS : OPENING_MS)
}

function skip() {
  if (performance.now() - startedAt < DOUBLE_TAP_MS) return
  isSkipped.value = true
  finish()
}

async function finish() {
  window.clearTimeout(timer)
  phase.value = 'open'
  await nextTick()
  // The button that had the focus is gone. From here, a screen reader reads the letter.
  sheet.value?.focus({ preventScroll: true })
  if (sheet.value && !wantsCalm()) {
    stopWatching = pressOnScroll(sheet.value.querySelectorAll<HTMLElement>('[data-type="sticker"]'))
  }
  emit('opened')
}

/** What jumps out of the stickers that were touched, from 0 to 1 of the sheet. */
const sparks = ref<{ id: number; x: number; y: number }[]>([])
let lastSpark = 0

/** The stickers are only decoration, so this is a surprise, and nobody needs it to read the letter. */
function touch({ clientX, clientY }: MouseEvent) {
  if (phase.value !== 'open' || !sheet.value || wantsCalm()) return
  // Who selects a piece of the text also ends with a click.
  if (window.getSelection()?.isCollapsed === false) return
  // A text can be over the sticker, and it lets the touch through.
  const box = document
    .elementsFromPoint(clientX, clientY)
    .find((element) => element.matches('.sticker'))
    ?.closest<HTMLElement>('[data-element-id]')
  const element = props.letter.elements[Number(box?.dataset.elementId)]
  const image = box?.querySelector<HTMLElement>('.sticker')
  if (!image || element?.type !== 'sticker' || !play(image, playOf(element.sticker))) return
  const { left, top, width, height } = sheet.value.getBoundingClientRect()
  sparks.value.push({ id: ++lastSpark, x: (clientX - left) / width, y: (clientY - top) / height })
  if (sparks.value.length > MOST_SPARKS) sparks.value.shift()
}
</script>

<template>
  <EnvelopeStage
    ref="stage"
    :theme="theme"
    :state="phase === 'open' ? 'gone' : phase"
    :height="stageHeight"
    :plain="plain"
    :settled="openNow"
    :style="{ '--opening': `${OPENING_MS}ms`, '--fading': `${FADING_MS}ms` }"
  >
    <template #letter>
      <article
        ref="sheet"
        class="letter"
        :class="[phase, scene.opening, { skipped: isSkipped }]"
        :style="look"
        :inert="phase !== 'open'"
        tabindex="-1"
        aria-label="Carta"
        @click="touch"
      >
        <div class="shadow" />
        <LetterCanvas class="whole" v-bind="{ letter, theme, photoUrl }" />
        <template v-if="isPacked">
          <RolledSheet v-if="scene.opening === 'scroll'" v-bind="{ letter, theme, photoUrl }" />
          <FoldedSheet
            v-else-if="fold.up + fold.down"
            v-bind="{ letter, theme, photoUrl, fold }"
            :zigzag="scene.opening === 'accordion'"
          />
        </template>
        <MoteBurst
          v-for="{ id, x, y } in sparks"
          :key="id"
          :style="{ '--burst-x': `${x * 100}%`, '--burst-y': `${y * 100}%` }"
          :flurry="scene.burst"
          :amount="9"
          :seed="id"
        />
      </article>
    </template>

    <button v-if="phase === 'sealed'" class="seal" type="button" @click="open">
      <span>Toca el sello para abrir la carta</span>
    </button>
    <button v-else-if="phase === 'opening'" class="skip" type="button" @click="skip">
      <span>Saltar</span>
    </button>
  </EnvelopeStage>
</template>

<style scoped>
.letter {
  --margin: 12px;
  /* All the width of a phone. On a large screen, bigger only while the whole letter fits. */
  --sheet-w: min(
    100cqw - 2 * var(--margin),
    max(30rem, min(38rem, (var(--stage) - 6rem) / var(--ratio)))
  );
  --sheet-h: calc(var(--sheet-w) * var(--ratio));

  position: relative;
  width: var(--sheet-w);
  height: var(--sheet-h);
  margin: max(clamp(var(--margin), 3.5cqw, 2.5rem), (var(--stage) - var(--sheet-h)) / 2) auto;
  outline: none;
  transform-origin: top;
}

/* What the letter casts on the desk. It is one shape for all the panels, so it grows with them. */
.shadow {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 20%);
  box-shadow: 0 1px 3px 1px rgb(0 0 0 / 12%), 0 8px 28px 2px rgb(0 0 0 / 20%);
  /* So that, folded, it is as tall as the base and under it. */
  transform-origin: 50% calc(var(--base) * 100% / max(1, var(--panels) - 1));
}

/* Marks of the folds, once it is open. */
.letter::after {
  position: absolute;
  inset: 0;
  pointer-events: none;
  content: '';
  background: linear-gradient(rgb(0 0 0 / 9%), transparent 0.6rem) 0 0 / 100% calc(100% / var(--panels));
  opacity: 0;
}

/* A parchment has none, but its ends stay a little curled. */
.letter.scroll::after {
  background:
    linear-gradient(rgb(0 0 0 / 16%), rgb(255 255 255 / 16%) 0.9rem, transparent 2.2rem),
    linear-gradient(0deg, rgb(0 0 0 / 20%), rgb(255 255 255 / 14%) 1rem, transparent 2.6rem);
}

.letter.open::after {
  opacity: 1;
  transition: opacity 600ms;
}

.sealed,
.opening {
  /* Folded, only the base is under the flaps. */
  .whole {
    clip-path: inset(
      calc(var(--base) * 100% / var(--panels)) -10%
        calc(100% - (var(--base) + 1) * 100% / var(--panels))
    );
  }

  .shadow {
    transform: scaleY(calc(1 / var(--panels)));
  }

  &.scroll {
    .whole {
      visibility: hidden;
    }

    .shadow {
      transform: scaleY(0);
    }
  }
}

.sealed {
  transform: translateY(var(--inside)) scale(var(--scale));
}

/* Opening. As in EnvelopeStage, only transform and opacity change. */
.opening {
  animation: come-out var(--opening) both;

  .shadow {
    animation: grow var(--opening) both;
  }

  &.scroll .shadow {
    animation-name: grow-from-nothing;
  }
}

@keyframes come-out {
  0%,
  23% {
    transform: translateY(var(--inside)) scale(var(--scale));
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  45% {
    transform: translateY(var(--out)) scale(var(--scale));
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  60%,
  100% {
    transform: none;
  }
}

@keyframes grow {
  0%,
  62% {
    transform: scaleY(calc(1 / var(--panels)));
  }
}

@keyframes grow-from-nothing {
  0%,
  60% {
    transform: scaleY(0);
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  98%,
  100% {
    transform: none;
  }
}

.fading {
  animation: appear calc(var(--fading) / 2) calc(var(--fading) / 2) both;
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  /* Each thing is put on the letter as soon as the paper under it is flat. */
  .opening,
  .open:not(.skipped) {
    :deep([data-type]) {
      --flat: calc(var(--opening) * (0.64 + 0.36 * min(1, var(--y) * var(--panels) / var(--shown))));
    }

    :deep([data-type='sticker']) {
      animation: stick 520ms var(--flat) backwards;
    }

    :deep(.tape) {
      transform-origin: 0 50%;
      animation: lay 420ms var(--flat) cubic-bezier(0.3, 0, 0.2, 1) backwards;
    }

    :deep(.picture) {
      animation: develop 2.4s var(--flat) backwards;
    }
  }

  .seal span {
    animation: appear 600ms 900ms both;
  }

  .open :deep(.sticker),
  .open :deep(.photo) {
    transition: 260ms cubic-bezier(0.2, 0.6, 0.4, 1);
    transition-property: scale, rotate, translate;
  }

  /* With a mouse, things come off the paper a little. */
  @media (hover: hover) {
    .open :deep(.sticker:hover) {
      translate: 0 -4%;
      rotate: -3deg;
      scale: 1.07;
    }

    .open :deep(.photo:hover) {
      translate: 0 -1.5%;
      scale: 1.025;
    }
  }
}

.open :deep(.sticker) {
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

/* A sticker that was touched lets go of a few small things. */
.letter > .burst {
  --reach: 5.5rem;
  --burst-wait: 0ms;
}

/* From a hand to the paper. */
@keyframes stick {
  0% {
    opacity: 0;
    scale: 1.7;
    translate: 0 -14%;
    animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.6);
  }
  46% {
    opacity: 1;
    scale: 0.93;
    translate: 0 0;
    animation-timing-function: cubic-bezier(0.2, 0.6, 0.4, 1);
  }
  70% {
    scale: 1.04;
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }
  100% {
    opacity: 1;
    scale: 1;
    translate: 0 0;
  }
}

@keyframes lay {
  from {
    transform: scaleX(0);
  }
}

/* Like the photo of an instant camera. */
@keyframes develop {
  from {
    filter: brightness(1.7) contrast(0.35) sepia(0.7);
    opacity: 0.25;
  }
}

button {
  position: absolute;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    outline-color: currentcolor;
  }
}

/* The whole envelope, with the words under it. */
.seal {
  top: var(--envelope-top);
  left: calc(50% - var(--envelope-w) / 2);
  width: var(--envelope-w);
  padding: calc(var(--envelope-h) + 1.75rem) 0 0.75rem;
  font-size: 1.625rem;
  line-height: 1.2;
}

/* The whole desk: whoever is in a hurry taps anywhere. */
.skip {
  inset: 0;
  display: grid;
  align-items: end;
  justify-items: center;
  width: 100%;
  padding: 0 0 max(1.25rem, env(safe-area-inset-bottom));

  &:focus-visible {
    outline-offset: -6px;
  }

  span {
    padding: 0.5rem 1.375rem;
    font-size: 1.5rem;
    line-height: 1.25;
    background: var(--desk);
    border-radius: 2rem;
    box-shadow: 0 2px 10px rgb(0 0 0 / 18%);
    animation: appear 300ms 400ms both;
  }
}
</style>
