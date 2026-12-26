<script setup lang="ts">
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'

/**
 * A panel of the folded letter, hanging from the one above, and carrying the ones below. Each has
 * its own copy of the letter, to show the piece that is written on it.
 */
defineProps<{
  letter: Letter
  theme: ThemeKit
  photoUrl: (photoId: string) => string | undefined
  /** 1 for the first one under the top of the letter. */
  index: number
  last: number
}>()
</script>

<template>
  <div class="flap" :style="{ '--index': index }">
    <div class="face written">
      <LetterCanvas class="copy" v-bind="{ letter, theme, photoUrl }" />
    </div>
    <div class="face shade" />
    <div class="face blank" />
    <FoldedFlap v-if="index < last" v-bind="{ letter, theme, photoUrl, last }" :index="index + 1" />
  </div>
</template>

<style scoped>
/* Folded, it lies on the panel above. */
.flap {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  height: 100%;
  transform: rotateX(180deg);
  transform-origin: top;
  transform-style: preserve-3d;
}

.face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
}

/* Stickers may stick out of the sides of the sheet, but not into the next panel. */
.written {
  clip-path: inset(0 -10%);
}

.copy {
  position: absolute;
  top: calc(var(--index) * -100%);
}

.shade {
  background: #000;
  opacity: 0;
  transform: translateZ(0.1px);
}

/* The back of the sheet. The panels are rolled up, so the first one covers all the others. */
.blank {
  background: linear-gradient(rgb(0 0 0 / 7%), transparent 12% 90%, rgb(0 0 0 / 4%)), var(--paper);
  transform: rotateX(180deg) translateZ(calc((4 - var(--index)) * 0.3px));
}
</style>
