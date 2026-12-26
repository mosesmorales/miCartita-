<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { publicUrl, ThemedQr } from '@/features/qr'
import type { Letter, LetterElement } from '@/shared/contracts'
import { envelopeColors, PaperEnvelope } from '@/shared/envelope'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'
import type { Pose } from './useStory'

const props = defineProps<{
  pose: Pose
  /** With its ornaments, from the moment that they are on it. */
  letter: Letter
  /** Changes with each decoration, so that the new ornaments fall on the sheet again. */
  round: number
  kit: ThemeKit
  /** The QR takes a while to draw, so it starts before it is needed. */
  drawQr: boolean
}>()

const writing = ref(false)
let wasWritten = false
watch(
  () => props.pose,
  (pose) => {
    writing.value = pose === 'written' && !wasWritten
    wasWritten ||= pose === 'written'
  },
)

const isClosed = computed(() => props.pose === 'sealed' || props.pose === 'delivered')

function elementId(element: LetterElement, index: number): string {
  return element.type === 'text' ? `text-${element.y}` : `ornament-${props.round}-${index}`
}

const canvas = computed(() => ({
  letter: props.letter,
  theme: props.kit,
  photoUrl: () => undefined,
  elementId,
}))
</script>

<!-- The steps next to it tell the same with words. -->
<template>
  <div class="stage" :class="[pose, { writing }]" :style="envelopeColors(kit)" aria-hidden="true">
    <div class="parcel">
      <PaperEnvelope :theme="kit" :open="!isClosed">
        <div class="folio">
          <div class="shadow" />
          <div class="top">
            <LetterCanvas v-bind="canvas" />
          </div>
          <div class="bottom">
            <div class="face">
              <div class="copy">
                <LetterCanvas v-bind="canvas" />
              </div>
            </div>
            <div class="face blank" />
          </div>
        </div>
      </PaperEnvelope>
    </div>

    <div class="card">
      <ThemedQr v-if="drawQr" :kit="kit" :url="publicUrl('/demo')" phrase="Ábreme con tu cámara" />
    </div>
  </div>
</template>

<style scoped>
/* Everything is measured from the sheet, which is 1.3 times as tall as it is wide. Folded in half,
   it has to fit in the envelope. */
.stage {
  --sheet-w: min(78cqw, 84cqh / 1.3, 27rem);
  --envelope-w: calc(var(--sheet-w) * 1.05);
  --envelope-h: calc(var(--envelope-w) * 0.7);
  --envelope-top: calc(58cqh - var(--envelope-h) / 2);
  --sheet-top: calc(50cqh - var(--sheet-w) * 0.65);
  --flap-time: 460ms;

  position: relative;
  container-type: size;
  overflow-y: clip;
}

.parcel {
  position: absolute;
  inset: 0;
}

.folio {
  position: absolute;
  top: var(--sheet-top);
  left: calc(50% - var(--sheet-w) / 2);
  width: var(--sheet-w);
  height: calc(var(--sheet-w) * 1.3);
  perspective: 1400px;
  transform-origin: top;
}

.shadow {
  position: absolute;
  inset: 0;
  box-shadow: 0 1px 3px 1px rgb(0 0 0 / 10%), 0 8px 28px 2px rgb(60 40 20 / 20%);
  transform-origin: top;
}

/* The stickers may stick out of the sheet, but not once it is folded. */
.top {
  position: absolute;
  inset: 0;
  clip-path: inset(-10% -12% 50%);
}

/* The lower half hangs from the middle of the sheet and folds over the upper one. */
.bottom {
  position: absolute;
  inset: 50% 0 0;
  transform-origin: top;
  transform-style: preserve-3d;
}

.face {
  position: absolute;
  inset: 0;
  clip-path: inset(0 -12% -20%);
  backface-visibility: hidden;
}

.copy {
  position: absolute;
  inset: -100% 0 0;
}

.blank {
  background: linear-gradient(rgb(0 0 0 / 7%), transparent 14%), var(--texture) 50% 0 / 28rem, var(--envelope);
  clip-path: none;
  transform: rotateX(180deg) translateZ(0.3px);
}

.stage :deep(.envelope) {
  opacity: 0;
  transform: translateY(60cqh);
}

:is(.folded, .inside, .sealed, .delivered) {
  .top {
    clip-path: inset(0 0 50%);
  }

  .bottom {
    transform: rotateX(180deg);
  }

  .shadow {
    transform: scaleY(0.5);
  }

  :deep(.envelope) {
    opacity: 1;
    transform: none;
  }
}

.folded .folio {
  transform: translateY(calc(var(--envelope-top) - var(--sheet-top) - var(--sheet-w) * 0.54)) scale(0.97);
}

:is(.inside, .sealed, .delivered) .folio {
  transform: translateY(calc(var(--envelope-top) - var(--sheet-top) + var(--sheet-w) * 0.05)) scale(0.97);
}

.card {
  position: absolute;
  right: 7cqw;
  bottom: 5cqh;
  width: min(44cqw, 46cqh, 16rem);
  opacity: 0;
  filter: drop-shadow(0 6px 14px rgb(60 40 20 / 28%));
  transform: translate(50cqw, 6cqh) rotate(22deg);
}

.delivered .card {
  opacity: 1;
  transform: rotate(4deg);
}

.delivered .parcel {
  transform: translate(-10cqw, -12cqh) rotate(-6deg) scale(0.84);
}

.blank :deep(.text) {
  visibility: hidden;
}

@media (prefers-reduced-motion: no-preference) {
  .folio,
  .bottom,
  .shadow,
  .top {
    transition: 640ms cubic-bezier(0.45, 0, 0.2, 1);
    transition-property: transform, clip-path;
  }

  .inside .folio {
    transition-duration: 480ms;
  }

  .stage :deep(.envelope) {
    transition: transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 160ms;
  }

  .parcel,
  .card {
    transition: transform 850ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 200ms;
  }

  /* One line after another, at the pace of a hand. */
  .writing :deep(.text) {
    animation: write 520ms cubic-bezier(0.4, 0.2, 0.7, 0.9) both;
  }

  .writing :deep(.element:nth-child(2) .text) {
    animation-delay: 460ms;
  }

  .writing :deep(.element:nth-child(3) .text) {
    animation-delay: 940ms;
  }

  .writing :deep(.element:nth-child(4) .text) {
    animation-delay: 1420ms;
  }

  .writing :deep(.element:nth-child(5) .text) {
    animation-delay: 1900ms;
  }

  .writing :deep(.element:nth-child(6) .text) {
    animation-delay: 2380ms;
  }

  .writing :deep(.element:nth-child(7) .text) {
    animation-delay: 2900ms;
  }

  .decorated :deep([data-element-id^='ornament']) {
    animation: press 420ms cubic-bezier(0.3, 1.5, 0.5, 1) both;
  }

  .decorated :deep([data-element-id^='ornament']:nth-child(2)) {
    animation-delay: 120ms;
  }

  .decorated :deep([data-element-id^='ornament']:nth-child(3)) {
    animation-delay: 240ms;
  }

  .decorated :deep([data-element-id^='ornament']:nth-child(4)) {
    animation-delay: 360ms;
  }

  .decorated :deep([data-element-id^='ornament']:nth-child(n + 5)) {
    animation-delay: 480ms;
  }
}

@keyframes write {
  from {
    clip-path: inset(-20% 100% -20% -5%);
  }
  to {
    clip-path: inset(-20% -5%);
  }
}

@keyframes press {
  from {
    opacity: 0;
    scale: 1.7;
  }
}
</style>
