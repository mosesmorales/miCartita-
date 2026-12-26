<script setup lang="ts">
import type { ThemeKit } from '@/shared/themes'
import { envelopeColors } from './colors'
import PaperEnvelope from './PaperEnvelope.vue'

/**
 * A sheet that comes out of its envelope, as tall as what is on it. For pages that are a letter:
 * the home page and the ones to sign in.
 */
defineProps<{
  theme: ThemeKit
  /** sealed: inside, and closed with wax. inside: the envelope is open. out: it can be read. */
  state: 'sealed' | 'inside' | 'out'
}>()

defineSlots<{
  /** What is on the sheet. */
  default?: () => unknown
  /** What shows of the sheet through the opening of the envelope. */
  nook?: () => unknown
  /** What is written on the envelope. */
  written?: () => unknown
}>()
</script>

<template>
  <div class="frame" :style="envelopeColors(theme)">
    <div class="set" :class="state">
      <PaperEnvelope :theme="theme" :open="state !== 'sealed'">
        <div class="window">
          <div class="sheet" :inert="state !== 'out'">
            <slot />
            <div class="nook" aria-hidden="true">
              <slot name="nook" />
            </div>
          </div>
        </div>
        <template #written>
          <slot name="written" />
        </template>
      </PaperEnvelope>
    </div>
  </div>
</template>

<style scoped>
.frame {
  container-type: inline-size;
}

.set {
  --envelope-w: min(100cqw, var(--envelope-max, 26rem));
  --envelope-h: calc(var(--envelope-w) * 0.7);
  --envelope-top: calc(100% - var(--envelope-h));

  position: relative;
  color: var(--ink);
}

/* The sheet is taller than the envelope. Its lower end hides behind this edge, never under it. */
.window {
  padding-bottom: calc(var(--envelope-h) * 0.08);
  clip-path: inset(-100vh -100vw 0);
}

.sheet {
  position: relative;
  width: calc(var(--envelope-w) * 0.92);
  margin: 0 auto;
  background: var(--texture) 50% 0 / 28rem, var(--envelope);
  box-shadow: 0 1px 3px 1px rgb(0 0 0 / 10%), 0 8px 28px 2px rgb(60 40 20 / 18%);
}

.nook {
  position: relative;
  height: calc(var(--envelope-h) * 0.92);
}

.sealed .sheet,
.inside .sheet {
  transform: translateY(calc(100% + var(--envelope-h) * 0.08));
}

@media (prefers-reduced-motion: no-preference) {
  .set {
    --flap-time: 480ms;
  }

  .sheet {
    transition: transform 420ms cubic-bezier(0.5, 0, 0.75, 0.4);
  }

  .out .sheet {
    transition: transform 1000ms 120ms cubic-bezier(0.16, 0.9, 0.24, 1);
  }

  /* First the sheet goes in, then the flap comes down and the seal is pressed. */
  .sealed {
    --flap-wait: 380ms;
  }
}
</style>
