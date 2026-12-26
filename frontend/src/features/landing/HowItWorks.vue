<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { decorate, replaceOrnaments } from '@/features/decorate'
import type { ThemeKit } from '@/shared/themes'
import { prefersCalm, useArrival, useReadingLine } from './motion'
import { storyLetter } from './story-letter'
import StoryStage from './StoryStage.vue'
import { useStory, type Pose } from './useStory'

const props = defineProps<{ kit: ThemeKit }>()

const STEPS: { title: string; text: string; pose: Pose }[] = [
  {
    title: 'Escríbela',
    text: 'Elige un papel y escribe lo que quieras decir. La letra a mano ya viene con el papel.',
    pose: 'written',
  },
  {
    title: 'Decórala sin saber dibujar',
    text: 'Con un toque, los stickers y la cinta se acomodan solos y nunca tapan tus palabras. Cada vez sale distinta.',
    pose: 'decorated',
  },
  {
    title: 'Ciérrala',
    text: 'Al publicarla se sella y ya nadie la cambia. Si es secreta, ponle una clave y una pista.',
    pose: 'sealed',
  },
  {
    title: 'Entrégala',
    text: 'Su QR sale con el mismo papel y los mismos stickers. Imprímelo, pégalo en un regalo o mándalo por mensaje.',
    pose: 'delivered',
  },
]

const steps = useTemplateRef('steps')
const section = useTemplateRef('section')
const isNear = useArrival(section, '100% 0px')

const { pose, goTo } = useStory(prefersCalm())
const active = ref(0)

// On a phone the words are read under the letter. On a large screen, next to it.
const line = () =>
  window.matchMedia('(min-width: 60rem)').matches ? '-60% 0px -39%' : '-74% 0px -25%'
useReadingLine(
  () => steps.value ?? [],
  line,
  (index) => {
    active.value = index
    goTo(STEPS[index]!.pose)
  },
)

/** The first decoration is always the same one. The rest are as random as in the editor. */
const seed = ref(7)
const round = ref(0)
const isDecorated = computed(() => pose.value !== 'blank' && pose.value !== 'written')
const letter = computed(() =>
  isDecorated.value
    ? {
        ...storyLetter,
        elements: replaceOrnaments(storyLetter, decorate(storyLetter, props.kit.theme, seed.value)),
      }
    : storyLetter,
)

function decorateAgain() {
  seed.value = Math.floor(Math.random() * 2 ** 32)
  round.value += 1
}
</script>

<template>
  <section ref="section" class="how" aria-labelledby="how-title">
    <h2 id="how-title">
      De tu celular a sus manos
    </h2>

    <div class="story">
      <StoryStage
        class="scene"
        :pose="pose"
        :letter="letter"
        :round="round"
        :kit="kit"
        :draw-qr="isNear"
      />

      <ol>
        <li
          v-for="(step, index) in STEPS"
          :key="step.title"
          ref="steps"
          :class="{ active: index === active }"
        >
          <div class="words">
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
            <button v-if="step.pose === 'decorated'" type="button" class="again" @click="decorateAgain">
              Decórala otra vez
            </button>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.how {
  padding-top: clamp(5rem, 16vw, 9rem);
}

h2 {
  margin: 0 1.25rem 1.5rem;
  font: 500 clamp(3rem, 12vw, 4.5rem) / 0.95 Caveat, cursive;
  text-align: center;
}

/* The letter stays on the screen while its steps go by. */
.scene {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 58svh;
  background: linear-gradient(#e9dfd0 calc(100% - 1.5rem), transparent);
}

ol {
  margin: 0;
  padding: 0 1.5rem;
  list-style: none;
}

li {
  min-height: 78svh;
}

li:last-child {
  min-height: 42svh;
}

.words {
  max-width: 26rem;
  margin: 0 auto;
  padding-top: 0.75rem;
}

h3 {
  margin: 0;
  font: 500 2.5rem / 1 Caveat, cursive;
}

.words p {
  margin: 0.5rem 0 0;
  font-size: 1.125rem;
  text-wrap: pretty;
}

.again {
  min-height: 2.75rem;
  margin-top: 0.875rem;
  padding: 0 1.125rem;
  color: inherit;
  font: 600 1rem system-ui, sans-serif;
  background: #fbf3e4;
  border: 1.5px solid currentcolor;
  border-radius: 0.5rem;
  cursor: pointer;
}

.again:active {
  translate: 0 1px;
}

@media (min-width: 60rem) {
  .story {
    display: grid;
    grid-template-columns: minmax(0, 24rem) minmax(0, 1fr);
    gap: 3rem;
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 2rem;
  }

  .scene {
    grid-area: 1 / 2;
    height: 100svh;
    background: none;
  }

  ol {
    grid-area: 1 / 1;
    padding: 0;
  }

  li,
  li:last-child {
    display: grid;
    align-content: center;
    min-height: 100svh;
  }

  .words {
    margin: 0;
  }

  h3 {
    font-size: 3.5rem;
  }

  .words p {
    font-size: 1.25rem;
  }

  @media (prefers-reduced-motion: no-preference) {
    .words {
      transition: opacity 300ms;
    }
  }

  li:not(.active) .words {
    opacity: 0.45;
  }
}
</style>
