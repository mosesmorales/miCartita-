<script setup lang="ts">
import { computed, useTemplateRef, type CSSProperties } from 'vue'
import { envelopeColors, PaperEnvelope } from '@/shared/envelope'
import type { ThemeKit } from '@/shared/themes'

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
}>()

defineSlots<{
  /** Goes inside the envelope, so the stage hides what does not fit until the envelope is gone. */
  letter?: () => unknown
  default?: () => unknown
}>()

const paper = useTemplateRef('paper')
/** Where the letter comes out of. */
const envelope = computed(() => paper.value?.back)
defineExpose({ envelope })

const look = computed<CSSProperties>(() => ({
  ...envelopeColors(props.theme),
  '--stage': props.height ?? '100svh',
  fontFamily: `"${props.theme.theme.font}", cursive`,
}))
</script>

<template>
  <div class="frame">
    <div class="stage" :class="[state, { plain, full: $slots.letter && state !== 'gone' }]" :style="look">
      <PaperEnvelope ref="paper" :theme="theme" :open="state === 'empty'" :gone="state === 'gone'">
        <slot name="letter" />
      </PaperEnvelope>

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

/* A tilt every now and then, so that people notice the seal. */
@media (prefers-reduced-motion: no-preference) {
  .sealed.full :deep(.wax) {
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

.opening :deep(.wax) {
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
</style>
