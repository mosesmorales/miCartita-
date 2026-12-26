<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ThemeKit } from '@/shared/themes'

const props = defineProps<{ theme: ThemeKit }>()

const id = useId()

// The same sticker that is in the middle of the QR: what someone scans is what they find here.
const motifUrl = computed(() => props.theme.stickerUrls[props.theme.theme.qr.center])
</script>

<template>
  <div class="seal" :style="{ '--motif': `url(&quot;${motifUrl}&quot;)` }">
    <svg viewBox="0 0 200 200">
      <defs>
        <radialGradient :id="`${id}-wax`" cx=".34" cy=".28" r=".85">
          <stop offset="0" stop-color="var(--wax-light)" />
          <stop offset=".5" stop-color="var(--wax)" />
          <stop offset="1" stop-color="var(--wax-shade)" />
        </radialGradient>
        <filter
          :id="`${id}-shadow`"
          x="-20%"
          y="-20%"
          width="140%"
          height="150%"
        >
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path :d="blob" transform="translate(2 9)" :filter="`url(#${id}-shadow)`" opacity=".4" />
      <path :d="blob" :fill="`url(#${id}-wax)`" />
      <path
        :d="blob"
        fill="none"
        stroke="var(--wax-light)"
        stroke-width="3"
        stroke-dasharray="130 420"
        stroke-dashoffset="-285"
        stroke-linecap="round"
        opacity=".7"
        transform="translate(6 6) scale(.94)"
      />
      <circle
        cx="99"
        cy="99"
        r="62"
        fill="var(--wax-shade)"
        opacity=".55"
      />
      <circle
        cx="101"
        cy="101.5"
        r="62"
        fill="var(--wax-light)"
        opacity=".7"
      />
      <circle cx="100" cy="100" r="61.5" fill="var(--wax)" />
    </svg>
    <i class="motif shade" />
    <i class="motif light" />
    <i class="motif" />
    <img :src="motifUrl" alt="" />
  </div>
</template>

<script lang="ts">
// An uneven drop, as hot wax leaves it.
const blob =
  'M184.1 74C187.7 85.7 184.6 97 183.4 110C182.2 122.9 183.3 135.1 177.3 146.1C171.3 157.1 161.2 164.9 150.1 171.1C139.1 177.3 128.4 178.1 115.9 180.4C103.5 182.7 93.6 185.2 80.9 183.9C68.3 182.5 55.4 180.5 45.5 172.9C35.5 165.2 30.9 153.2 25.8 141.5C20.7 129.7 19.1 120.1 17.3 107.5C15.5 94.9 12.2 83.2 15.8 71.3C19.3 59.4 27.5 49.8 36.9 41.6C46.3 33.3 56.5 30.7 68.1 25.5C79.7 20.4 88.7 14.3 101.2 13C113.8 11.7 126.6 12.6 137.8 18.3C148.9 24 154.9 34.7 163.2 44.7C171.5 54.7 180.4 62.2 184.1 74Z'
</script>

<style scoped>
.seal {
  position: relative;
  isolation: isolate;
  aspect-ratio: 1;
}

svg {
  position: absolute;
  inset: 0;
  overflow: visible;
}

.motif {
  position: absolute;
  inset: 26%;
  background: var(--wax);
  mask: var(--motif) center / contain no-repeat;
}

.motif.shade {
  background: var(--wax-shade);
  translate: -1.6% -1.8%;
}

.motif.light {
  background: var(--wax-light);
  translate: 1.8% 2%;
}

/* The drawing of the sticker, pressed into the wax: its light and shade in the color of the wax. */
img {
  position: absolute;
  inset: 26%;
  width: 48%;
  opacity: 0.38;
  mix-blend-mode: luminosity;
}
</style>
