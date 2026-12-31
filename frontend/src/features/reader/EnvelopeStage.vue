<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch, type CSSProperties } from 'vue'
import { envelopeColors, PaperEnvelope, paletteOf } from '@/shared/envelope'
import type { ThemeKit } from '@/shared/themes'
import DeskLight from './scene/DeskLight.vue'
import MoteAir from './scene/MoteAir.vue'
import MoteBurst from './scene/MoteBurst.vue'
import { sceneOf } from './scene/scenes'
import SceneVisitor from './scene/SceneVisitor.vue'

const props = defineProps<{
  theme: ThemeKit
  /**
   * sealed: closed. opening: the flap lifts and the envelope leaves. fading: it just fades away.
   * empty: open, with nothing inside. gone: only the desk is left.
   */
  state: 'sealed' | 'opening' | 'fading' | 'empty' | 'gone'
  height?: string
  /** Without the light on the desk, for a page that goes on around it with the same color. */
  plain?: boolean
  /** The envelope was already on the desk, so it does not come again, and nobody visits it. */
  settled?: boolean
}>()

const slots = defineSlots<{
  /** Goes inside the envelope, so the stage hides what does not fit until the envelope is gone. */
  letter?: () => unknown
  default?: () => unknown
}>()

/** What floats around stops soon after the letter opens, to leave people alone with it. */
const CALM_AFTER_MS = 4500

const paper = useTemplateRef('paper')
/** Where the letter comes out of. */
const envelope = computed(() => paper.value?.back)
defineExpose({ envelope })

const scene = computed(() => sceneOf(props.theme.theme))
const visitorUrl = computed(() => {
  const { visitor } = scene.value
  if (props.settled) return undefined
  // The first version of a theme may not have the sticker yet.
  return visitor && props.theme.stickerUrls[visitor.sticker]
})
const wax = computed(() => ({
  shapes: ['crumb' as const],
  colors: [paletteOf(props.theme.theme).wax],
  size: [0.3, 0.7] as [number, number],
  motion: 'fall' as const,
}))

const look = computed<CSSProperties>(() => ({
  ...envelopeColors(props.theme),
  '--stage': props.height ?? '100svh',
  fontFamily: `"${props.theme.theme.font}", cursive`,
}))

const isCalm = ref(false)
const isAlive = computed(() => Boolean(slots.letter) && !isCalm.value)
let timer: number | undefined
watch(
  () => props.state,
  (state) => {
    if (state === 'gone') timer = window.setTimeout(() => (isCalm.value = true), CALM_AFTER_MS)
  },
)
onBeforeUnmount(() => window.clearTimeout(timer))

/** From -1 to 1: where the mouse is, seen from the middle of the envelope. */
const lean = ref({ x: 0, y: 0 })

function follow({ pointerType, clientX, clientY, currentTarget }: PointerEvent) {
  if (pointerType !== 'mouse' || props.state !== 'sealed') return
  const { left, top, width } = (currentTarget as HTMLElement).getBoundingClientRect()
  const height = envelope.value ? envelope.value.offsetTop * 2 + envelope.value.offsetHeight : width
  lean.value = { x: within((clientX - left) / width), y: within((clientY - top) / height) }
}

function within(share: number): number {
  return Math.min(1, Math.max(-1, share * 2 - 1))
}

function rest() {
  lean.value = { x: 0, y: 0 }
}
</script>

<template>
  <div class="frame">
    <div
      class="stage"
      :class="[state, settled ? 'settled' : scene.arrival, { plain, full: $slots.letter && state !== 'gone' }]"
      :style="look"
      @pointermove="follow"
      @pointerleave="rest"
    >
      <DeskLight v-if="!plain" :class="{ resting: isCalm }" :light="scene.light" />
      <div v-if="isAlive" class="around" :class="{ leaving: state === 'gone' }">
        <MoteAir v-if="scene.air" :flurry="scene.air" plane="far" />
        <SceneVisitor
          v-if="scene.visitor && visitorUrl"
          :path="scene.visitor.path"
          :url="visitorUrl"
          :startled="state !== 'sealed'"
        />
      </div>

      <div class="rig" :style="{ '--lean-x': lean.x, '--lean-y': lean.y }">
        <PaperEnvelope
          ref="paper"
          :theme="theme"
          :open="state === 'empty'"
          :gone="state === 'gone'"
          :breakable="state !== 'empty'"
        >
          <slot name="letter" />
          <MoteBurst
            v-if="isAlive && (state === 'opening' || state === 'gone')"
            class="contents"
            :flurry="scene.burst"
            :amount="30"
          />
        </PaperEnvelope>
        <MoteBurst v-if="state === 'opening'" class="crumbs" :flurry="wax" :amount="9" />
      </div>

      <div v-if="isAlive && scene.air" class="around near" :class="{ leaving: state !== 'sealed' }">
        <MoteAir :flurry="scene.air" plane="near" />
      </div>

      <slot />
    </div>
  </div>
</template>

<style scoped>
.frame {
  container-type: inline-size;
}

.stage {
  --envelope-w: min(84cqw, 26rem, var(--stage) * 0.5);
  --envelope-h: calc(var(--envelope-w) * 0.7);
  --envelope-top: calc(var(--stage) * 0.42 - var(--envelope-h) / 2);

  position: relative;
  display: flow-root;
  min-height: var(--stage);
  overflow-x: clip;
  color: var(--ink);
  background:
    radial-gradient(110% 75% at 30% 12%, var(--glow), transparent) 0 0 / 100% var(--stage) no-repeat,
    var(--desk);
}

.stage.plain {
  background: none;
}

.stage.full {
  height: var(--stage);
  overflow: clip;
}

/* The origin of everything on it, also while it moves. */
.rig {
  position: relative;
  display: flow-root;
}

.around {
  transition: opacity 3.5s 0.8s;
}

.around.leaving {
  opacity: 0;
}

/* What is over the letter goes before there is anything to read. */
.around.near {
  transition: opacity 0.9s 0.7s;
}

.contents,
.crumbs {
  --burst-x: 50%;
  --reach: min(46cqw, 24rem, var(--stage) * 0.42);
}

.contents {
  --burst-y: calc(var(--envelope-top) + var(--envelope-h) * 0.16);
  --burst-wait: calc(var(--opening) * 0.17);
}

.crumbs {
  --burst-y: calc(var(--envelope-top) + var(--envelope-h) * 0.6);
  --burst-wait: calc(var(--opening) * 0.035);
  --reach: calc(var(--envelope-w) * 0.24);
}

@media (prefers-reduced-motion: reduce) {
  .around,
  .contents,
  .crumbs {
    display: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  /* The envelope was there without them. */
  .settled .around {
    animation: join 900ms both;
  }

  /* It leans towards the mouse, like something that is really there. */
  .rig {
    transition: transform 300ms cubic-bezier(0.2, 0.6, 0.4, 1);
  }

  .sealed .rig {
    transform: perspective(1100px) rotateX(calc(var(--lean-y) * -7deg)) rotateY(calc(var(--lean-x) * 9deg));
  }

  /* The envelope comes to the desk. It keeps coming if someone is quick to open it. */
  .full .rig {
    transform-origin: 50% calc(var(--stage) * 0.42);
  }

  .full.drop .rig {
    animation: drop 1000ms 150ms both;
  }

  .full.slide .rig {
    animation: slide 1000ms 150ms both;
  }

  .full.float .rig {
    animation: float 1700ms 100ms both;
  }

  /* A tilt every now and then, so that people notice the seal. */
  .sealed.full :deep(.wax) {
    animation: invite 5s 2.4s infinite;
  }
}

@keyframes join {
  from {
    opacity: 0;
  }
}

@keyframes drop {
  0% {
    translate: 0 -75svh;
    rotate: -9deg;
    animation-timing-function: cubic-bezier(0.4, 0, 0.9, 0.7);
  }
  52% {
    translate: 0 0;
    rotate: 1.4deg;
    scale: 1;
    animation-timing-function: cubic-bezier(0.1, 0.7, 0.5, 1);
  }
  68% {
    translate: 0 -1.1rem;
    rotate: 0.6deg;
    animation-timing-function: cubic-bezier(0.5, 0, 0.9, 0.7);
  }
  84% {
    translate: 0 0;
    rotate: -0.3deg;
    animation-timing-function: cubic-bezier(0.1, 0.7, 0.5, 1);
  }
  100% {
    translate: 0 0;
    rotate: 0deg;
  }
}

@keyframes slide {
  0% {
    translate: 100cqw 6rem;
    rotate: 24deg;
    animation-timing-function: cubic-bezier(0.12, 0.6, 0.25, 1);
  }
  78% {
    translate: -0.5rem 0;
    rotate: -1.6deg;
    animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
  }
  100% {
    translate: 0 0;
    rotate: 0deg;
  }
}

/* From side to side, like a leaf. */
@keyframes float {
  0% {
    translate: -14cqw calc(var(--stage) * -0.75);
    rotate: -13deg;
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }
  42% {
    translate: 8cqw calc(var(--stage) * -0.24);
    rotate: 9deg;
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }
  76% {
    translate: -2cqw calc(var(--stage) * -0.03);
    rotate: -3.5deg;
    animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
  }
  100% {
    translate: 0 0;
    rotate: 0deg;
  }
}

@keyframes invite {
  0%,
  84%,
  100% {
    transform: none;
  }
  88% {
    transform: rotate(-6deg) scale(1.06);
  }
  92% {
    transform: rotate(5deg) scale(1.06);
  }
  96% {
    transform: rotate(-2deg) scale(1.02);
  }
}

.fading :deep(.envelope) {
  animation: fade-away calc(var(--fading) / 2) both;
}

/* Both halves of the envelope fade at once, so what is inside must not show through. */
.fading :deep(.back) {
  background: var(--envelope);
}

.fading :deep(.back::after),
.fading :deep(.back .lining) {
  visibility: hidden;
}

@keyframes fade-away {
  to {
    opacity: 0;
  }
}

/* Opening. Every step is a share of --opening, which LetterReveal sets. Only transform and opacity
   change, so the phone can move everything without painting it again. */
.opening :deep(.envelope) {
  animation: leave var(--opening) both;
}

.opening :deep(.flap.outside) {
  animation: lift-outside var(--opening) both;
}

.opening :deep(.flap.inside) {
  animation: lift-inside var(--opening) both;
}

.opening :deep(.flap.outside .dusk) {
  animation: darken var(--opening) both;
}

.opening :deep(.flap.inside .dusk) {
  animation: lighten var(--opening) both;
}

.opening :deep(.flap-shadow) {
  animation: fade-shadow var(--opening) both;
}

.opening :deep(.wax.upper) {
  animation: snap-up var(--opening) both;
}

.opening :deep(.wax.lower) {
  animation: snap-down var(--opening) both;
}

/* The finger presses the seal, and it breaks. */
@keyframes snap-up {
  0% {
    transform: none;
  }
  3% {
    transform: scale(0.9);
    animation-timing-function: cubic-bezier(0.1, 0.8, 0.3, 1);
  }
  5.5%,
  100% {
    transform: translateY(-5%) rotate(-5deg);
  }
}

@keyframes snap-down {
  0% {
    transform: none;
  }
  3% {
    transform: scale(0.9);
    animation-timing-function: cubic-bezier(0.1, 0.8, 0.3, 1);
  }
  5.5%,
  100% {
    transform: translateY(6%) rotate(6deg);
  }
}

@keyframes lift-outside {
  0%,
  7% {
    transform: perspective(1000px) rotateX(0deg);
    animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1);
  }
  27%,
  100% {
    transform: perspective(1000px) rotateX(180deg);
  }
}

@keyframes lift-inside {
  0%,
  7% {
    transform: perspective(1000px) rotateX(-180deg);
    animation-timing-function: cubic-bezier(0.5, 0, 0.3, 1);
  }
  27%,
  100% {
    transform: perspective(1000px) rotateX(0deg);
  }
}

@keyframes darken {
  0%,
  10% {
    opacity: 0;
  }
  17%,
  100% {
    opacity: 0.3;
  }
}

@keyframes lighten {
  0%,
  14% {
    opacity: 0.4;
  }
  27%,
  100% {
    opacity: 0;
  }
}

@keyframes fade-shadow {
  0%,
  7% {
    opacity: 0.34;
  }
  14%,
  100% {
    opacity: 0;
  }
}

@keyframes leave {
  0% {
    transform: none;
  }
  3% {
    transform: scale(0.985);
  }
  6%,
  36% {
    transform: none;
    animation-timing-function: cubic-bezier(0.5, 0, 0.75, 0.5);
  }
  58%,
  100% {
    /* Below the desk, together with the open flap. */
    transform: translateY(calc(var(--stage) * 0.58 + var(--envelope-h) * 1.2)) rotate(-4deg);
  }
}
</style>
