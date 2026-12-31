<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import WaxSeal from './WaxSeal.vue'

/**
 * An envelope of paper, closed with wax or with its flap up. It has two halves, and what goes in
 * the slot stays between them, so it can slide in and out.
 *
 * Whoever uses it is positioned, takes its colors from envelopeColors() and says where it goes with
 * --envelope-top, --envelope-w and --envelope-h. The flap waits --flap-wait and takes --flap-time to
 * move. Without them it is where it should be at once.
 */
defineProps<{
  theme: ThemeKit
  open?: boolean
  /** Only what was inside stays. */
  gone?: boolean
  /** The seal comes in two halves, one on the flap and one on the envelope, to break it. */
  breakable?: boolean
}>()

defineSlots<{
  /** What is inside. */
  default?: () => unknown
  /** What is written on the envelope. */
  written?: () => unknown
}>()

const id = useId()

/** Where the letter comes out of. */
const back = useTemplateRef('back')
defineExpose({ back })
</script>

<template>
  <div
    v-if="!gone"
    ref="back"
    class="envelope"
    :class="{ open }"
    aria-hidden="true"
  >
    <div class="back">
      <div class="lining" />
    </div>
    <div class="flap inside">
      <div class="paper" />
      <div class="lining" />
      <div class="dusk" />
    </div>
  </div>

  <slot />

  <div v-if="!gone" class="envelope front" :class="{ open }" aria-hidden="true">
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
    <slot name="written" />
    <svg class="flap-shadow" viewBox="0 0 300 210" preserveAspectRatio="none">
      <path d="M4 0H296L158 128Q150 134 142 128Z" :filter="`url(#${id}-shadow)`" />
    </svg>
    <div class="flap outside">
      <div class="paper" />
      <svg class="lines" viewBox="0 0 300 130" preserveAspectRatio="none">
        <path class="edge" d="M0 0L140 121Q150 129.5 160 121L300 0" />
      </svg>
      <div class="dusk" />
      <WaxSeal class="wax" :class="{ upper: breakable }" :theme="theme" />
    </div>
    <WaxSeal v-if="breakable" class="wax lower" :theme="theme" />
  </div>
</template>

<style scoped>
.envelope {
  position: absolute;
  top: var(--envelope-top);
  left: calc(50% - var(--envelope-w) / 2);
  width: var(--envelope-w);
  height: var(--envelope-h);
  /* The raised flap is still over what comes out, although nobody sees that face. */
  pointer-events: none;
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

/* The two halves meet along an uneven crack. The upper one goes on a little under the other, so that
   nothing shows between them until they part. */
.wax.upper {
  clip-path: polygon(-20% -20%, 120% -20%, 120% 49%, 84% 52%, 70% 46%, 55% 55%, 41% 48%, 26% 56%, 12% 50%, -20% 54%);
}

.wax.lower {
  top: calc(62% * 0.97);
  clip-path: polygon(-20% 52%, 12% 48%, 26% 54%, 41% 46%, 55% 53%, 70% 44%, 84% 50%, 120% 47%, 120% 130%, -20% 130%);
}

/* Both faces turn together around the edge of the envelope. */
.flap,
.flap-shadow {
  transition: var(--flap-time, 0s) var(--flap-wait, 0s) cubic-bezier(0.5, 0, 0.3, 1);
  transition-property: transform, opacity;
}

.open .flap.outside {
  transform: perspective(1000px) rotateX(180deg);
}

.open .flap.inside {
  transform: perspective(1000px) rotateX(0deg);
}

.open .flap-shadow {
  opacity: 0;
}

/* The wax goes up with the flap. To close it again, it is pressed once the flap is down. */
.wax {
  transition: 180ms calc(var(--flap-wait, 0s) + var(--flap-time, 0s)) cubic-bezier(0.5, 0, 0.8, 0.5);
  transition-property: scale, opacity;
}

.open .wax {
  opacity: 0;
  scale: 1.7;
  transition: 0s var(--flap-time, 0s);
}
</style>
