<script setup lang="ts">
import type { Letter } from '@/shared/contracts'
import type { ThemeKit } from '@/shared/themes'
import FoldedFlap from './FoldedFlap.vue'
import type { Fold } from './folds'

/**
 * The parts of the letter that are folded over the base, over the letter itself. It moves when its
 * parent has the class .opening: --opening is how long all of the opening takes.
 */
defineProps<{
  letter: Letter
  theme: ThemeKit
  photoUrl: (photoId: string) => string | undefined
  fold: Fold
  /** All the parts at once, each to the other side. Otherwise, one after another. */
  zigzag: boolean
}>()
</script>

<template>
  <div class="folded" :class="{ zigzag }" :style="{ '--flaps': fold.up + fold.down }" aria-hidden="true">
    <FoldedFlap
      v-if="fold.down"
      v-bind="{ letter, theme, photoUrl, fold }"
      side="down"
      :index="1"
    />
    <FoldedFlap
      v-if="fold.up"
      v-bind="{ letter, theme, photoUrl, fold }"
      side="up"
      :index="1"
    />
  </div>
</template>

<style scoped>
.folded {
  position: absolute;
  top: calc(var(--base) * 100% / var(--panels));
  right: 0;
  left: 0;
  height: calc(100% / var(--panels));
  perspective: 1400px;
  perspective-origin: 50% calc(var(--stage) / 2);
}

/* Rolled up, the first one covers all the others. The one that goes up covers them, too. */
:deep(.flap) {
  --back: calc((4 - var(--index)) * 0.3px);
}

:deep(.flap.up) {
  --back: 1.8px;
}

/* In a zigzag, the last one is on top. */
.zigzag :deep(.flap) {
  --front: calc(var(--index) * 0.3px);
  --back: calc(var(--index) * 0.3px);
}

.zigzag :deep(.flap.even) {
  transform: rotateX(-180deg);
}

/* The flaps share the last 44% of the time, and each starts before the one before it lands. */
.opening > .folded :deep(.flap) {
  --share: calc(0.44 / (1 + 0.55 * (var(--flaps) - 1)));
  --turn: calc(var(--opening) * var(--share));
  --wait: calc(var(--opening) * (0.56 + (var(--panel) - 1) * 0.55 * var(--share)));

  animation: unfold var(--turn) var(--wait) cubic-bezier(0.45, 0, 0.35, 1) both;
}

.opening > .folded :deep(.flap.up) {
  --wait: calc(var(--opening) * 0.56);
}

.opening > .folded :deep(.flap > .shade) {
  animation: catch-light var(--turn) var(--wait) both;
}

.opening > .folded.zigzag :deep(.flap) {
  --turn: calc(var(--opening) * 0.42);
  --wait: calc(var(--opening) * 0.57);

  animation: stretch var(--turn) var(--wait) both;
}

.opening > .folded.zigzag :deep(.flap.even) {
  animation-name: stretch-back;
}

/* The light comes from above, so the parts that face down stay darker. */
.opening > .folded.zigzag :deep(.flap.even > .shade) {
  animation-name: catch-less-light;
}

@keyframes unfold {
  to {
    transform: rotateX(0deg);
  }
}

@keyframes catch-light {
  0%,
  50% {
    opacity: 0.22;
  }
}

@keyframes catch-less-light {
  0%,
  50% {
    opacity: 0.07;
  }
}

/* It gives a little when it is all stretched, and stays. */
@keyframes stretch {
  0% {
    transform: rotateX(180deg);
    animation-timing-function: cubic-bezier(0.45, 0, 0.4, 1);
  }
  72% {
    transform: rotateX(5deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
  }
  86% {
    transform: rotateX(16deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.4, 1);
  }
  100% {
    transform: rotateX(0deg);
  }
}

@keyframes stretch-back {
  0% {
    transform: rotateX(-180deg);
    animation-timing-function: cubic-bezier(0.45, 0, 0.4, 1);
  }
  72% {
    transform: rotateX(-10deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.5, 1);
  }
  86% {
    transform: rotateX(-32deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.4, 1);
  }
  100% {
    transform: rotateX(0deg);
  }
}
</style>
