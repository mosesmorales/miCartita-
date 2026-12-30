<script setup lang="ts">
import { computed } from 'vue'
import { scatter } from './motes'
import type { Light } from './scenes'

/** What falls on the desk: the shade of some leaves, the sun through a window, small lights. */
const props = defineProps<{ light: Light }>()

/** Every light counts from the start of the page, so it goes on when another screen takes its place. */
const since = `${-Math.round(performance.now())}ms`

const spots = computed(() => {
  const { kind, colors } = props.light
  if (kind === 'bokeh') {
    return scatter({ shapes: ['bokeh'], colors, size: [2.5, 8], motion: 'twinkle' }, 16, 11)
  }
  if (kind === 'disco') return scatter({ shapes: ['dot'], colors, size: [1.2, 3.4], motion: 'drift' }, 44, 3)
  return []
})
</script>

<template>
  <div class="light" :class="light.kind" :style="{ '--tone': light.colors[0], '--since': since }" aria-hidden="true">
    <template v-if="light.kind === 'leaves'">
      <svg v-for="side in ['left', 'right']" :key="side" :class="side" viewBox="-40 -40 440 440">
        <path :d="branch" />
      </svg>
    </template>

    <svg v-else-if="light.kind === 'window'" class="panes" viewBox="0 0 400 500">
      <path d="M150 0L262 0L190 205L66 205ZM282 0L398 0L338 205L212 205ZM58 228L182 228L104 455L-34 455ZM204 228L330 228L262 455L128 455Z" />
    </svg>

    <svg v-else-if="light.kind === 'water'" class="waves" viewBox="0 0 400 400" preserveAspectRatio="none">
      <path v-for="wave in waves" :key="wave" :d="wave" />
    </svg>

    <template v-else-if="light.kind === 'stars'">
      <svg class="sky" viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice">
        <path :d="sky" />
      </svg>
      <i class="comet" />
    </template>

    <div v-else-if="light.kind === 'candle'" class="flame" />

    <i
      v-for="(spot, index) in spots"
      v-else
      :key="index"
      class="spot"
      :style="spot"
    />
  </div>
</template>

<script lang="ts">
/** A branch with its leaves in pairs, from the corner to the middle of the drawing. */
const branch = Array.from({ length: 11 }, (_, index) => {
  const way = index / 10
  const x = 330 * way
  const y = 40 * way + 210 * way * way
  const size = 74 - 34 * way
  const lean = 8 + 46 * way
  return [-62, 58].map((side) => leaf(x, y, size * (index % 3 ? 1 : 0.78), lean + side)).join('')
}).join('')

function leaf(x: number, y: number, size: number, turn: number): string {
  const at = (along: number, across: number) => {
    const angle = (turn * Math.PI) / 180
    const point = [
      x + along * size * Math.cos(angle) - across * size * Math.sin(angle),
      y + along * size * Math.sin(angle) + across * size * Math.cos(angle),
    ]
    return point.map((value) => value.toFixed(1)).join(' ')
  }
  return `M${at(0.08, 0)}C${at(0.35, 0.34)} ${at(0.8, 0.3)} ${at(1.15, 0)}C${at(0.8, -0.3)} ${at(0.35, -0.34)} ${at(0.08, 0)}Z`
}

const waves = Array.from({ length: 7 }, (_, index) => {
  const y = 20 + index * 58
  const swell = index % 2 ? 16 : -16
  return `M-60 ${y}C20 ${y + swell * 2} 80 ${y - swell} 150 ${y + swell}S290 ${y - swell * 2} 340 ${y}S430 ${y + swell} 470 ${y - swell}`
})

/** Dots of three sizes, always in the same place. */
const sky = Array.from({ length: 90 }, (_, index) => {
  const x = (index * 247.3) % 400
  const y = (index * 151.7 + (index % 7) * 23) % 400
  const size = [0.9, 0.55, 0.4][index % 3]!
  return `M${(x - size).toFixed(1)} ${y.toFixed(1)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0`
}).join('')
</script>

<style scoped>
.light {
  position: absolute;
  inset: 0 0 auto;
  height: var(--stage);
  overflow: hidden;
  pointer-events: none;
}

svg {
  position: absolute;
  overflow: visible;
}

/* The blur is painted once. After that only the whole drawing moves. */
.leaves svg {
  width: clamp(20rem, 78cqw, 44rem);
  fill: var(--tone);
  opacity: 0.17;
  filter: blur(7px);
}

.left {
  top: -4rem;
  left: -5rem;
  transform-origin: 0 0;
  animation: sway 7s var(--since) ease-in-out infinite alternate;
}

.right {
  right: -6rem;
  bottom: -5rem;
  transform-origin: 100% 100%;
  scale: -1;
  animation: sway 9s calc(var(--since) - 3s) ease-in-out infinite alternate;
}

.panes {
  top: -6%;
  right: -4%;
  width: clamp(24rem, 70cqw, 56rem);
  fill: var(--tone);
  opacity: 0.5;
  filter: blur(6px);
  animation: slide 14s var(--since) ease-in-out infinite alternate;
}

.waves {
  inset: -5% -10%;
  width: 120%;
  height: 110%;
  fill: none;
  stroke: var(--tone);
  stroke-width: 11;
  opacity: 0.34;
  filter: blur(7px);
  animation: ripple 6s var(--since) ease-in-out infinite alternate;
}

.sky {
  inset: 0;
  width: 100%;
  height: 100%;
  fill: var(--tone);
  opacity: 0.75;
}

.comet {
  position: absolute;
  top: 12%;
  left: 74%;
  width: 11rem;
  height: 2px;
  background: linear-gradient(90deg, var(--tone), transparent);
  border-radius: 2px;
  rotate: -32deg;
  opacity: 0;
  animation: shoot 7s calc(var(--since) + 1.4s) infinite;
}

.flame {
  position: absolute;
  inset: 8% -30% -20%;
  background: radial-gradient(closest-side, var(--tone), transparent);
  opacity: 0.4;
  animation: flicker 3.4s var(--since) ease-in-out infinite;
}

.spot {
  position: absolute;
  top: calc(var(--y) * 100% - 2rem);
  left: calc(var(--x) * 100% - 2rem);
  width: var(--size);
  height: var(--size);
  background: var(--image) center / contain no-repeat;
}

.bokeh .spot {
  opacity: 0.5;
  animation: breathe calc(5s + var(--pace) * 5s) calc(var(--since) - var(--x) * 9s) ease-in-out infinite alternate;
}

/* Spots of a mirror ball: all of them turn around the same place, over the desk. */
.disco .spot {
  opacity: 0.6;
  transform-origin: 50% -30rem;
  animation: orbit calc(16s + var(--pace) * 6s) var(--since) linear infinite alternate;
}

@container (width < 40rem) {
  .disco .spot:nth-child(n + 27) {
    display: none;
  }
}

.resting * {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .light * {
    animation: none;
  }
}

@keyframes sway {
  from {
    transform: rotate(-1.6deg);
  }
  to {
    transform: rotate(1.8deg) translate(0.4rem, 0.3rem);
  }
}

@keyframes slide {
  to {
    transform: translate(-1.6rem, 0.8rem);
  }
}

@keyframes ripple {
  from {
    transform: translate(-1.4rem, -0.4rem) scaleY(0.97);
  }
  to {
    transform: translate(1.4rem, 0.5rem) scaleY(1.04);
  }
}

@keyframes shoot {
  0% {
    transform: translateX(6rem) scaleX(0.2);
    opacity: 0;
  }
  2% {
    opacity: 1;
  }
  13%,
  100% {
    transform: translateX(-26rem) scaleX(1);
    opacity: 0;
  }
}

@keyframes flicker {
  0%,
  100% {
    opacity: 0.42;
  }
  18% {
    opacity: 0.34;
  }
  31% {
    opacity: 0.45;
  }
  52% {
    opacity: 0.3;
  }
  70% {
    opacity: 0.44;
  }
}

@keyframes breathe {
  from {
    transform: translateY(0.6rem);
    opacity: 0.18;
  }
  to {
    transform: translateY(-0.6rem);
    opacity: 0.6;
  }
}

@keyframes orbit {
  from {
    transform: rotate(-14deg);
  }
  to {
    transform: rotate(14deg);
  }
}
</style>
