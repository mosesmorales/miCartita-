<script setup lang="ts">
import { computed } from 'vue'
import { scatter, type Flurry } from './motes'

/** What floats around the envelope while it waits: petals, snow, bubbles. */
const props = defineProps<{
  flurry: Flurry
  /** far: many and small, for behind the envelope. near: a few big ones, out of focus, before it. */
  plane: 'far' | 'near'
}>()

const motes = computed(() =>
  props.plane === 'far' ? scatter(props.flurry, 26, 7) : scatter(props.flurry, 6, 23),
)
</script>

<template>
  <div class="air" :class="[flurry.motion, plane]" aria-hidden="true">
    <i v-for="(mote, index) in motes" :key="index" :style="mote" />
  </div>
</template>

<style scoped>
.air {
  position: absolute;
  inset: 0 0 auto;
  height: var(--stage);
  overflow: hidden;
  pointer-events: none;
}

i {
  /* Each has its own time, and starts somewhere in the middle of its way. */
  --time: calc(var(--slowest) * (1 - 0.45 * var(--pace)));
  --wait: calc(var(--time) * -1 * var(--y));

  position: absolute;
  left: calc(var(--x) * 100%);
  width: var(--size);
  height: var(--size);
  background: var(--image) center / contain no-repeat;
}

.near i {
  scale: 2.1;
  filter: blur(1.5px);
  opacity: 0.75;
}

/* A phone has less room, and less strength. */
@container (width < 40rem) {
  .far i:nth-child(n + 15),
  .near i:nth-child(n + 4) {
    display: none;
  }
}

.fall {
  --slowest: 15s;

  i {
    top: -4rem;
    animation:
      fall var(--time) var(--wait) linear infinite,
      sway calc(var(--time) * 0.23) ease-in-out infinite alternate,
      turn calc(var(--time) * 0.6) linear infinite;
  }

  &.near {
    --slowest: 10s;
  }
}

.rise {
  --slowest: 16s;

  i {
    bottom: -4rem;
    animation:
      rise var(--time) var(--wait) linear infinite,
      sway calc(var(--time) * 0.2) ease-in-out infinite alternate;
  }
}

.drift {
  --slowest: 70s;

  i {
    top: calc(var(--y) * 88%);
    left: -20%;
    animation: drift var(--time) calc(var(--time) * -1 * var(--x)) linear infinite;
  }
}

.twinkle {
  --slowest: 5s;

  i {
    top: calc(var(--y) * 100%);
    animation: twinkle var(--time) calc(var(--time) * -1 * var(--x)) ease-in-out infinite;
  }
}

@keyframes fall {
  to {
    transform: translateY(calc(var(--stage) + 8rem));
  }
}

@keyframes rise {
  to {
    transform: translateY(calc((var(--stage) + 8rem) * -1));
  }
}

@keyframes drift {
  to {
    transform: translateX(140cqw);
  }
}

@keyframes sway {
  from {
    translate: -1.1rem;
  }
  to {
    translate: 1.1rem;
  }
}

@keyframes turn {
  to {
    rotate: var(--axis) var(--turn);
  }
}

@keyframes twinkle {
  0%,
  100% {
    opacity: 0.12;
    scale: 0.6;
  }
  50% {
    opacity: 1;
    scale: 1;
  }
}
</style>
