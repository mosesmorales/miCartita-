<script setup lang="ts">
import { computed, useId, useTemplateRef, type CSSProperties } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import { paletteOf } from './palette'
import WaxSeal from './WaxSeal.vue'

const props = defineProps<{
  theme: ThemeKit
  /**
   * sealed: closed. opening: the flap lifts and the envelope leaves. fading: it just fades away.
   * empty: open, with nothing inside. gone: only the desk is left.
   */
  state: 'sealed' | 'opening' | 'fading' | 'empty' | 'gone'
  height?: string
}>()

defineSlots<{
  /** Goes inside the envelope, so the stage hides what does not fit until the envelope is gone. */
  letter?: () => unknown
  default?: () => unknown
}>()

const id = useId()

/** Where the letter comes out of. */
const envelope = useTemplateRef('envelope')
defineExpose({ envelope })

const look = computed<CSSProperties>(() => {
  const palette = paletteOf(props.theme.theme)
  const { stickerUrls, textureUrl } = props.theme
  const [first, second = first] = Object.values(stickerUrls)
  return {
    '--stage': props.height ?? '100svh',
    '--desk': palette.desk,
    '--glow': palette.glow,
    '--ink': palette.ink,
    '--envelope': palette.envelope,
    '--envelope-shade': palette.envelopeShade,
    '--liner': palette.liner,
    '--wax': palette.wax,
    '--wax-light': palette.waxLight,
    '--wax-shade': palette.waxShade,
    '--texture': `url("${textureUrl}")`,
    '--pattern': `url("${first}"), url("${second}")`,
    fontFamily: `"${props.theme.theme.font}", cursive`,
  }
})
</script>

<template>
  <div class="frame">
    <div class="stage" :class="[state, { full: $slots.letter && state !== 'gone' }]" :style="look">
      <div v-if="state !== 'gone'" ref="envelope" class="envelope" aria-hidden="true">
        <div class="back">
          <div class="lining" />
        </div>
        <div class="flap inside">
          <div class="paper" />
          <div class="lining" />
          <div class="dusk" />
        </div>
      </div>

      <slot name="letter" />

      <div v-if="state !== 'gone'" class="envelope" aria-hidden="true">
        <div class="pocket">
          <div class="paper side left" />
          <div class="paper side right" />
          <svg class="lines" viewBox="0 0 300 210" preserveAspectRatio="none">
            <defs>
              <filter
                :id="`${id}-shadow`"
                x="-10%"
                y="-20%"
                width="120%"
                height="140%"
              >
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <path class="cast" d="M-6 212L142 97Q150 91 158 97L306 212" :filter="`url(#${id}-shadow)`" />
          </svg>
          <div class="paper bottom" />
          <svg class="lines" viewBox="0 0 300 210" preserveAspectRatio="none">
            <path class="edge" d="M0 210L142 101.5Q150 95.5 158 101.5L300 210" />
            <path class="edge faint" d="M0 0L128 100M300 0L172 100" />
          </svg>
        </div>
        <svg class="flap-shadow" viewBox="0 0 300 210" preserveAspectRatio="none">
          <path d="M4 0H296L158 128Q150 134 142 128Z" :filter="`url(#${id}-shadow)`" />
        </svg>
        <div class="flap outside">
          <div class="paper" />
          <svg class="lines" viewBox="0 0 300 130" preserveAspectRatio="none">
            <path class="edge" d="M0 0L140 121Q150 129.5 160 121L300 0" />
          </svg>
          <div class="dusk" />
          <WaxSeal class="wax" :theme="theme" />
        </div>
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

.stage.full {
  height: var(--stage);
  overflow: clip;
}

.envelope {
  position: absolute;
  top: var(--envelope-top);
  left: calc(50% - var(--envelope-w) / 2);
  width: var(--envelope-w);
  height: var(--envelope-h);
}

.back {
  position: absolute;
  inset: 1px;
  overflow: hidden;
  background: var(--envelope-shade);
  border-radius: 1.2% / 1.7%;
  box-shadow: 0 1px 2px rgb(0 0 0 / 22%), 0 14px 34px rgb(0 0 0 / 24%), 0 40px 70px rgb(0 0 0 / 12%);
}

.paper {
  position: absolute;
  inset: 0;
  background: var(--texture) 0 0 / 300px, var(--envelope);
}

.lining {
  position: absolute;
  inset: 0;
  background: var(--pattern), var(--liner);
  background-position: 0 0, 22px 22px;
  background-size: 44px 44px;
}

.back .lining {
  inset: 0 3%;
}

/* It is darker inside an envelope. */
.back::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(rgb(0 0 0 / 34%), rgb(0 0 0 / 12%) 50%);
}

/* The flap is one sheet of paper with two faces. Each face turns on its own, and the browser
   only paints the one that looks at us. */
.flap {
  position: absolute;
  left: 0;
  width: 100%;
  height: 62%;
  transform-style: preserve-3d;
}

.flap > * {
  backface-visibility: hidden;
}

.flap.outside {
  top: 0;
  transform-origin: top;
}

.flap.outside .paper,
.flap.outside .dusk {
  clip-path: polygon(0 0, 100% 0, 53.4% 93%, 52% 96.4%, 50.7% 97.8%, 50% 98%, 49.3% 97.8%, 48% 96.4%, 46.6% 93%);
}

.flap.outside .paper {
  background: linear-gradient(rgb(255 255 255 / 16%), transparent 55%), var(--texture) 40px 90px / 300px, var(--envelope);
}

.flap.inside {
  bottom: 100%;
  transform: perspective(1000px) rotateX(-180deg);
  transform-origin: bottom;
}

.flap.inside .paper,
.flap.inside .dusk {
  clip-path: polygon(0 100%, 100% 100%, 53.4% 7%, 52% 3.6%, 50.7% 2.2%, 50% 2%, 49.3% 2.2%, 48% 3.6%, 46.6% 7%);
}

.flap.inside .lining {
  clip-path: polygon(6% 100%, 94% 100%, 52% 13%, 50% 11%, 48% 13%);
}

.dusk {
  position: absolute;
  inset: 0;
  background: #000;
  opacity: 0;
}

.flap-shadow {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.34;
}

.pocket {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 1.2% / 1.7%;
}

.side.left {
  clip-path: polygon(0 0, 52% 54%, 0 100%);
}

.side.right {
  clip-path: polygon(100% 0, 48% 54%, 100% 100%);
}

.side {
  background: linear-gradient(rgb(0 0 0 / 5%), rgb(0 0 0 / 5%)), var(--texture) 0 0 / 300px, var(--envelope);
}

.bottom {
  background: linear-gradient(transparent 60%, rgb(0 0 0 / 7%)), var(--texture) 120px 30px / 300px, var(--envelope);
  clip-path: polygon(0 100%, 47.3% 48.3%, 48.7% 46.5%, 50% 45.9%, 51.3% 46.5%, 52.7% 48.3%, 100% 100%);
}

.lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.cast {
  fill: #000;
  opacity: 0.3;
}

.edge {
  fill: none;
  stroke: var(--envelope-shade);
  stroke-width: 1;
  opacity: 0.55;
}

.edge.faint {
  opacity: 0.35;
}

.wax {
  position: absolute;
  top: 97%;
  left: 50%;
  width: 25%;
  translate: -50% -58%;
}

/* A tilt every now and then, so that people notice the seal. */
@media (prefers-reduced-motion: no-preference) {
  .sealed.full .wax {
    animation: invite 5s 1.2s infinite;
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

.fading .envelope {
  animation: fade-away calc(var(--fading) / 2) both;
}

/* Both halves of the envelope fade at once, so what is inside must not show through. */
.fading .back {
  background: var(--envelope);

  &::after,
  .lining {
    visibility: hidden;
  }
}

@keyframes fade-away {
  to {
    opacity: 0;
  }
}

/* Opening. Every step is a share of --opening, which LetterReveal sets. Only transform and opacity
   change, so the phone can move everything without painting it again. */
.opening .envelope {
  animation: leave var(--opening) both;
}

.opening .flap.outside {
  animation: lift-outside var(--opening) both;
}

.opening .flap.inside {
  animation: lift-inside var(--opening) both;
}

.opening .flap.outside .dusk {
  animation: darken var(--opening) both;
}

.opening .flap.inside .dusk {
  animation: lighten var(--opening) both;
}

.opening .flap-shadow {
  animation: fade-shadow var(--opening) both;
}

.opening .wax {
  animation: press var(--opening) both;
}

@keyframes press {
  0%,
  7%,
  100% {
    transform: none;
  }
  3.5% {
    transform: scale(0.9);
  }
}

@keyframes lift-outside {
  0%,
  6% {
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
  6% {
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
  6% {
    opacity: 0;
  }
  16%,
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
  6% {
    opacity: 0.34;
  }
  14%,
  100% {
    opacity: 0;
  }
}

@keyframes leave {
  0%,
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

.empty .flap.outside {
  visibility: hidden;
}

.empty .flap-shadow {
  visibility: hidden;
}

.empty .flap.inside {
  transform: none;
}
</style>
