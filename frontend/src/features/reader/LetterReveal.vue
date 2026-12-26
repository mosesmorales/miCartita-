<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'
import EnvelopeStage from './EnvelopeStage.vue'
import FoldedFlap from './FoldedFlap.vue'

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

const phase = ref<'sealed' | 'opening' | 'fading' | 'open'>('sealed')
const stage = useTemplateRef('stage')
const sheet = useTemplateRef('sheet')

/** Folded, the letter has to fit in an envelope that is 0.7 times as tall as it is wide. */
const panels = computed(() => Math.max(1, Math.ceil(props.letter.sheetRatio / 0.7)))
/** Three are enough to fill a screen. The rest of a very long letter is out of sight by then. */
const flaps = computed(() => Math.min(panels.value - 1, 3))

const packet = ref({ scale: 0.5, inside: 0, out: 0 })

const look = computed(() => {
  const { theme, textureUrl } = props.theme
  return {
    '--ratio': props.letter.sheetRatio,
    '--panels': panels.value,
    '--flaps': flaps.value,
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
  const height = offsetHeight / panels.value
  const scale = 0.94 * Math.min(envelope.offsetWidth / offsetWidth, envelope.offsetHeight / height)
  const inside = envelope.offsetTop + (envelope.offsetHeight - height * scale) / 2
  const out = Math.max(8, envelope.offsetTop - height * scale * 0.85)
  packet.value = { scale, inside: inside - offsetTop, out: Math.min(0, out - offsetTop) }
}

let resizes: ResizeObserver | undefined
let timer: number | undefined
let startedAt = 0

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
  window.clearTimeout(timer)
})

function open() {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  phase.value = calm ? 'fading' : 'opening'
  startedAt = performance.now()
  timer = window.setTimeout(finish, calm ? FADING_MS : OPENING_MS)
}

function skip() {
  if (performance.now() - startedAt > DOUBLE_TAP_MS) finish()
}

async function finish() {
  window.clearTimeout(timer)
  phase.value = 'open'
  await nextTick()
  // The button that had the focus is gone. From here, a screen reader reads the letter.
  sheet.value?.focus({ preventScroll: true })
  emit('opened')
}
</script>

<template>
  <EnvelopeStage
    ref="stage"
    :theme="theme"
    :state="phase === 'open' ? 'gone' : phase"
    :height="stageHeight"
    :plain="plain"
    :style="{ '--opening': `${OPENING_MS}ms`, '--fading': `${FADING_MS}ms` }"
  >
    <template #letter>
      <article
        ref="sheet"
        class="letter"
        :class="phase"
        :style="look"
        :inert="phase !== 'open'"
        tabindex="-1"
        aria-label="Carta"
      >
        <div class="shadow" />
        <LetterCanvas class="whole" v-bind="{ letter, theme, photoUrl }" />
        <div v-if="flaps && (phase === 'sealed' || phase === 'opening')" class="folded" aria-hidden="true">
          <FoldedFlap v-bind="{ letter, theme, photoUrl }" :index="1" :last="flaps" />
        </div>
      </article>
    </template>

    <button v-if="phase === 'sealed'" class="seal" type="button" @click="open">
      Toca el sello para abrir la carta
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
  transform-origin: top;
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

.letter.open::after {
  opacity: 1;
  transition: opacity 600ms;
}

.folded {
  position: absolute;
  inset: 0 0 auto;
  height: calc(100% / var(--panels));
  perspective: 1400px;
  perspective-origin: 50% calc(var(--stage) / 2);
}

.sealed,
.opening {
  /* Folded, only the top of the letter is under the flaps. */
  .whole {
    clip-path: inset(-5% -10% calc(100% - 100% / var(--panels)) -10%);
  }

  .shadow {
    transform: scaleY(calc(1 / var(--panels)));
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

  /* The flaps share the last 44% of the time, and each starts before the one above lands. */
  :deep(.flap) {
    --turn: calc(var(--opening) * 0.44 / (1 + 0.55 * (var(--flaps) - 1)));
    --wait: calc(var(--opening) * 0.56 + (var(--index) - 1) * 0.55 * var(--turn));

    animation: unfold var(--turn) var(--wait) cubic-bezier(0.45, 0, 0.35, 1) both;
  }

  :deep(.flap > .shade) {
    animation: catch-light var(--turn) var(--wait) both;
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

@keyframes unfold {
  to {
    transform: rotateX(0deg);
  }
}

@keyframes catch-light {
  0%,
  50% {
    opacity: 0.24;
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
