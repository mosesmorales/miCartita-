<script setup lang="ts">
import type { Visitor } from './scenes'

/** A sticker of the theme that comes by while the envelope waits. */
defineProps<{
  path: Visitor['path']
  url: string
  /** The envelope is opening: whoever was resting on it leaves. */
  startled: boolean
}>()

const STEPS = 7
</script>

<template>
  <div class="visitor" :class="[path, { startled }]" aria-hidden="true">
    <template v-if="path === 'walk'">
      <img
        v-for="step in STEPS"
        :key="step"
        :src="url"
        :style="{ '--step': step - 1, '--side': step % 2 ? 1 : -1 }"
        alt=""
      />
    </template>
    <div v-else class="way">
      <img :src="url" alt="" />
    </div>
  </div>
</template>

<style scoped>
.visitor {
  position: absolute;
  inset: 0 0 auto;
  height: var(--stage);
  overflow: hidden;
  pointer-events: none;
}

.way,
.walk img {
  position: absolute;
}

img {
  display: block;
  width: 100%;
  filter: drop-shadow(0 3px 3px rgb(0 0 0 / 20%));
}

/* A paper plane: from one side to the other, over the envelope. */
.cross .way {
  top: 17%;
  left: -7rem;
  width: 5.5rem;
  animation: cross 11s 1.1s infinite both;
}

.cross img {
  animation: soar 11s 1.1s infinite both;
}

@keyframes cross {
  0% {
    transform: none;
    animation-timing-function: cubic-bezier(0.3, 0.1, 0.6, 1);
  }
  38%,
  100% {
    transform: translateX(calc(100cqw + 12rem));
  }
}

@keyframes soar {
  0% {
    transform: translateY(7rem) rotate(8deg);
    animation-timing-function: cubic-bezier(0.3, 0, 0.7, 1);
  }
  13% {
    transform: translateY(0.5rem) rotate(-7deg);
    animation-timing-function: cubic-bezier(0.3, 0, 0.7, 1);
  }
  24% {
    transform: translateY(2.2rem) rotate(9deg);
    animation-timing-function: cubic-bezier(0.3, 0, 0.7, 1);
  }
  38%,
  100% {
    transform: translateY(-5rem) rotate(-14deg);
  }
}

/* A butterfly: it comes to rest on a corner of the envelope, and leaves when it opens. */
.land .way {
  top: calc(var(--envelope-top) - 2.4rem);
  left: calc(50% - var(--envelope-w) / 2 + 0.75rem);
  width: 3.6rem;
  animation: arrive 3.4s 0.9s both;
}

.land img {
  rotate: -16deg;
  animation:
    flap 130ms 0.9s 26 alternate ease-in-out,
    flap 1.5s 4.3s infinite alternate ease-in-out;
}

.land.startled .way {
  animation: leave 1.5s both;
}

.land.startled img {
  animation: flap 120ms infinite alternate ease-in-out;
}

@keyframes arrive {
  0% {
    transform: translate(calc(50cqw + var(--envelope-w) / 2 + 2rem), -9rem) rotate(-30deg);
    animation-timing-function: cubic-bezier(0.3, 0, 0.6, 1);
  }
  28% {
    transform: translate(calc(var(--envelope-w) * 0.62), 2rem) rotate(-52deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }
  55% {
    transform: translate(calc(var(--envelope-w) * 0.3), -5.5rem) rotate(-24deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }
  80% {
    transform: translate(1rem, -2.6rem) rotate(-34deg);
    animation-timing-function: cubic-bezier(0.3, 0, 0.3, 1);
  }
  100% {
    transform: none;
  }
}

@keyframes leave {
  0% {
    transform: none;
    animation-timing-function: cubic-bezier(0.3, 0, 0.6, 1);
  }
  35% {
    transform: translate(-1rem, -5rem) rotate(18deg);
    animation-timing-function: cubic-bezier(0.4, 0, 0.7, 1);
  }
  100% {
    transform: translate(calc(-50cqw + var(--envelope-w) / 2 - 7rem), calc(var(--stage) * -0.34)) rotate(-34deg);
  }
}

@keyframes flap {
  to {
    transform: scaleX(0.32);
  }
}

/* Balloons. */
.rise .way {
  bottom: -9rem;
  left: 68%;
  width: 6.5rem;
  animation: rise 13s 0.6s linear infinite both;
}

.rise img {
  transform-origin: 50% 100%;
  animation: swing 2.6s ease-in-out infinite alternate;
}

@keyframes rise {
  72%,
  100% {
    transform: translateY(calc((var(--stage) + 18rem) * -1));
  }
}

@keyframes swing {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(6deg);
  }
}

/* A little boat along the lower edge. */
.sail .way {
  bottom: 4%;
  left: -7rem;
  width: 6rem;
  animation: sail 24s -5s linear infinite both;
}

.sail img {
  transform-origin: 50% 80%;
  animation: bob 1.9s ease-in-out infinite alternate;
}

@keyframes sail {
  to {
    transform: translateX(calc(100cqw + 14rem));
  }
}

@keyframes bob {
  from {
    transform: rotate(-5deg) translateY(0.25rem);
  }
  to {
    transform: rotate(5deg) translateY(-0.25rem);
  }
}

/* Footprints that cross the desk, one after another, and fade. */
.walk img {
  top: calc(94% - var(--step) * 3.4% + var(--side) * 0.7rem);
  left: calc(6% + var(--step) * 13.4%);
  width: 2rem;
  rotate: 62deg;
  opacity: 0;
  animation: tread 8s calc(1.2s + var(--step) * 330ms) infinite both;
}

@keyframes tread {
  0% {
    transform: scale(1.35);
    opacity: 0;
  }
  3%,
  42% {
    transform: none;
    opacity: 0.85;
  }
  60%,
  100% {
    transform: none;
    opacity: 0;
  }
}
</style>
