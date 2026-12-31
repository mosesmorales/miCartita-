<script setup lang="ts">
import { computed } from 'vue'
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'
import { pieceOf, type Fold } from './folds'

/**
 * A panel of the folded letter, hanging from the one before, and carrying the ones after it. Each
 * has its own copy of the letter, to show the piece that is written on it.
 */
const props = defineProps<{
  letter: Letter
  theme: ThemeKit
  photoUrl: (photoId: string) => string | undefined
  fold: Fold
  side: 'up' | 'down'
  /** 1 for the one next to the base. */
  index: number
}>()

const panel = computed(() => props.fold.base + (props.side === 'up' ? -props.index : props.index))
const piece = computed(() => pieceOf(props.letter, props.fold.panels, panel.value))
</script>

<template>
  <div
    class="flap"
    :class="[side, index % 2 ? 'odd' : 'even']"
    :style="{ '--index': index, '--panel': panel }"
  >
    <div class="face written">
      <LetterCanvas class="copy" v-bind="{ letter: piece, theme, photoUrl }" />
    </div>
    <div class="face shade" />
    <div class="face blank" />
    <FoldedFlap
      v-if="index < fold[side]"
      v-bind="{ letter, theme, photoUrl, fold, side }"
      :index="index + 1"
    />
  </div>
</template>

<style scoped>
.flap {
  position: absolute;
  left: 0;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}

/* Folded, it lies on the panel that it hangs from. */
.down {
  top: 100%;
  transform: rotateX(180deg);
  transform-origin: top;
}

.up {
  bottom: 100%;
  transform: rotateX(-180deg);
  transform-origin: bottom;
}

.face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
}

/* Stickers may stick out of the sides of the sheet, but not into the next panel. */
.written {
  clip-path: inset(0 -10%);
  transform: translateZ(var(--front, 0px));
}

.copy {
  position: absolute;
  top: calc(var(--panel) * -100%);
}

.shade {
  background: #2b1a10;
  opacity: 0;
  transform: translateZ(calc(var(--front, 0px) + 0.1px));
}

/* The back of the sheet. */
.blank {
  background: linear-gradient(rgb(0 0 0 / 7%), transparent 12% 90%, rgb(0 0 0 / 4%)), var(--paper);
  transform: rotateX(180deg) translateZ(var(--back));
}
</style>
