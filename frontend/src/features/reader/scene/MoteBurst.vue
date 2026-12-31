<script setup lang="ts">
import { computed } from 'vue'
import { scatter, type Flurry } from './motes'

/**
 * Things that jump out from one place, once. Whoever uses it says where with --burst-x and --burst-y,
 * how far with --reach and when with --burst-wait.
 */
const props = defineProps<{ flurry: Flurry; amount: number; seed?: number }>()

const motes = computed(() => scatter(props.flurry, props.amount, props.seed ?? 5))
</script>

<template>
  <div class="burst" :class="flurry.motion" aria-hidden="true">
    <i v-for="(mote, index) in motes" :key="index" :style="mote" />
  </div>
</template>

<style scoped>
.burst {
  position: absolute;
  top: var(--burst-y);
  left: var(--burst-x);
  pointer-events: none;
}

i {
  --time: calc(1.5s + var(--pace) * 1.1s);
  --wait: calc(var(--burst-wait, 0s) + var(--y) * 260ms);
  /* From -1 to 1. */
  --side: calc(var(--x) * 2 - 1);

  position: absolute;
  width: var(--size);
  height: var(--size);
  margin: calc(var(--size) / -2);
  background: var(--image) center / contain no-repeat;
  animation:
    spread var(--time) var(--wait) cubic-bezier(0.12, 0.6, 0.4, 1) both,
    toss var(--time) var(--wait) both,
    turn var(--time) var(--wait) linear both;
}

/* What weighs nothing keeps going up. */
.rise i,
.twinkle i,
.drift i {
  --time: calc(1.8s + var(--pace) * 1.4s);

  animation-name: spread, soar, sway;
  animation-timing-function: cubic-bezier(0.12, 0.6, 0.4, 1), cubic-bezier(0.2, 0.7, 0.4, 1), ease-in-out;
}

@keyframes spread {
  from {
    translate: calc(var(--side) * var(--reach) * 0.16) 0;
  }
  to {
    translate: calc(var(--side) * var(--reach)) 0;
  }
}

/* Opacity goes in the same keyframes as the way up, to have fewer animations on a phone. */
@keyframes toss {
  0% {
    transform: translateY(0) scale(0.3);
    opacity: 0;
    animation-timing-function: cubic-bezier(0.16, 0.7, 0.4, 1);
  }
  8%,
  70% {
    opacity: 1;
  }
  36% {
    transform: translateY(calc(var(--reach) * (-0.35 - 0.75 * var(--pace)))) scale(1);
    animation-timing-function: cubic-bezier(0.5, 0, 0.85, 0.75);
  }
  100% {
    transform: translateY(calc(var(--reach) * 1.5)) scale(1);
    opacity: 0;
  }
}

@keyframes soar {
  0% {
    transform: translateY(0) scale(0.3);
    opacity: 0;
  }
  8%,
  70% {
    opacity: 1;
  }
  100% {
    transform: translateY(calc(var(--reach) * (-0.5 - 1.1 * var(--pace)))) scale(1);
    opacity: 0;
  }
}

@keyframes turn {
  to {
    rotate: var(--axis) calc(var(--turn) * 1.6);
  }
}

@keyframes sway {
  0% {
    rotate: 0deg;
  }
  30% {
    rotate: -14deg;
  }
  70% {
    rotate: 14deg;
  }
  100% {
    rotate: -6deg;
  }
}

/* Fewer on a phone, where they are also closer together. */
@container (width < 40rem) {
  i:nth-child(n + 21) {
    display: none;
  }
}
</style>
