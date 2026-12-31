<script setup lang="ts">
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import type { ThemeKit } from '@/shared/themes'

/**
 * The letter rolled up like a parchment. When its parent has the class .opening, the roll goes down
 * and leaves the letter behind it.
 *
 * The window goes down and what is in it goes up by the same amount, so the letter stays still while
 * more and more of it shows. This way only transforms change.
 */
defineProps<{
  letter: Letter
  theme: ThemeKit
  photoUrl: (photoId: string) => string | undefined
}>()
</script>

<template>
  <div class="rolled" aria-hidden="true">
    <div class="window">
      <div class="still">
        <LetterCanvas class="copy" v-bind="{ letter, theme, photoUrl }" />
      </div>
    </div>
    <div class="rail">
      <div class="roll">
        <div class="ribbon" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.rolled {
  position: absolute;
  inset: 0;
}

/* A little wider than the sheet, for the stickers that stick out of it. */
.window,
.still {
  position: absolute;
  inset: 0 -10%;
}

.still {
  inset: 0;
}

.window {
  overflow: hidden;
  transform: translateY(-100%);
}

.still {
  transform: translateY(100%);
}

.copy {
  position: absolute;
  left: calc(100% / 12);
  width: calc(100% * 10 / 12);
}

/* As tall as the letter, to go down by its height. */
.rail {
  position: absolute;
  inset: 0;
}

.roll {
  position: absolute;
  top: -1px;
  right: -1.2%;
  left: -1.2%;
  height: var(--roll);
  background:
    linear-gradient(
      rgb(0 0 0 / 30%),
      rgb(255 255 255 / 10%) 22%,
      rgb(255 255 255 / 34%) 36%,
      rgb(0 0 0 / 4%) 58%,
      rgb(0 0 0 / 38%)
    ),
    var(--paper);
  border-radius: 0.4rem / 50%;
  transform-origin: top;
  box-shadow: 0 0.6rem 1rem rgb(0 0 0 / 26%), 0 -0.3rem 0.7rem rgb(0 0 0 / 14%);
}

/* What keeps it rolled until it is out of the envelope. */
.ribbon {
  position: absolute;
  inset: -3% 47%;
  background: linear-gradient(rgb(0 0 0 / 30%), rgb(255 255 255 / 30%) 38%, rgb(0 0 0 / 34%)), var(--wax);
  border-radius: 2px;
}

.opening > .rolled {
  .window,
  .still,
  .rail {
    animation: var(--opening) both;
  }

  .window {
    animation-name: reveal;
  }

  .still {
    animation-name: stay;
  }

  .rail {
    animation-name: go-down;
  }

  .roll {
    animation: get-thin var(--opening) both;
  }

  .ribbon {
    animation: untie var(--opening) both;
  }
}

@keyframes reveal {
  0%,
  60% {
    transform: translateY(-100%);
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  98%,
  100% {
    transform: none;
  }
}

@keyframes stay {
  0%,
  60% {
    transform: translateY(100%);
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  98%,
  100% {
    transform: none;
  }
}

@keyframes go-down {
  0%,
  60% {
    transform: none;
    animation-timing-function: cubic-bezier(0.4, 0, 0.3, 1);
  }
  98%,
  100% {
    transform: translateY(100%);
  }
}

@keyframes get-thin {
  0%,
  60% {
    transform: none;
    opacity: 1;
  }
  90% {
    transform: scaleY(0.5);
    opacity: 1;
  }
  98%,
  100% {
    transform: scaleY(0.2);
    opacity: 0;
  }
}

@keyframes untie {
  0%,
  47% {
    transform: none;
    opacity: 1;
    animation-timing-function: cubic-bezier(0.4, 0, 0.9, 0.7);
  }
  62%,
  100% {
    transform: translateY(7rem) rotate(24deg);
    opacity: 0;
  }
}
</style>
