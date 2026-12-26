<script setup lang="ts">
import { ref } from 'vue'
import {
  exampleLetters,
  examplePhotoUrl,
  type Letter,
  type LetterElement,
} from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import { getTheme } from '@/shared/themes'
import DecorateButton from './DecorateButton.vue'
import { decorate, replaceOrnaments, type Intensity } from './decorate'

const INTENSITIES: { value: Intensity; label: string; seeds: number[] }[] = [
  { value: 'simple', label: 'Sencilla', seeds: [1, 2, 3, 4] },
  { value: 'normal', label: 'Normal', seeds: [5, 6, 7, 8] },
  { value: 'lavish', label: 'Muy decorada', seeds: [9, 10, 11, 12] },
]

const sheets = exampleLetters.map((example) => {
  const kit = getTheme(example.theme.id, example.theme.version)
  // Without what the example has glued by hand, to see only what the decoration does.
  const plain: Letter = {
    ...example,
    elements: example.elements.filter(({ type }) => type === 'text' || type === 'photo'),
  }
  return {
    kit,
    trial: ref(plain),
    rows: INTENSITIES.map(({ value, label, seeds }) => ({
      label,
      samples: seeds.map((seed) => ({
        seed,
        letter: withElements(plain, replaceOrnaments(plain, decorate(plain, kit.theme, seed, value))),
      })),
    })),
  }
})

function withElements(letter: Letter, elements: LetterElement[]): Letter {
  return { ...letter, elements }
}
</script>

<template>
  <main>
    <h1>Lámina del decorado automático</h1>
    <p>Doce resultados por tema, con cartas inventadas. Arriba de cada grupo puedes probar el botón.</p>

    <section v-for="{ kit, trial, rows } in sheets" :key="kit.theme.id">
      <h2>{{ kit.theme.name }}</h2>

      <div class="trial">
        <DecorateButton
          :letter="trial.value"
          :theme="kit.theme"
          @decorate="trial.value = withElements(trial.value, $event)"
        />
        <LetterCanvas class="letter" :letter="trial.value" :theme="kit" :photo-url="examplePhotoUrl" />
      </div>

      <div class="samples" :data-theme="kit.theme.id">
        <template v-for="{ label, samples } in rows" :key="label">
          <h3>{{ label }}</h3>
          <!-- The same letter twelve times would be endless with a screen reader. -->
          <LetterCanvas
            v-for="{ seed, letter } in samples"
            :key="seed"
            class="letter"
            aria-hidden="true"
            :letter="letter"
            :theme="kit"
            :photo-url="examplePhotoUrl"
          />
        </template>
      </div>
    </section>
  </main>
</template>

<style scoped>
main {
  max-width: 80rem;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;
}

h1,
h2 {
  font: 500 2.5rem / 1.1 Caveat, cursive;
}

h1 {
  margin: 0 0 0.5rem;
}

h2 {
  margin: 3.5rem 0 1rem;
}

.trial {
  display: grid;
  gap: 1.25rem;
  max-width: 24rem;
}

.samples {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 1rem;
}

.samples h3 {
  grid-column: 1 / -1;
  margin: 1rem 0 0;
  font-size: 1.125rem;
}

.letter {
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(60 40 20 / 20%), 0 8px 20px rgb(60 40 20 / 14%);
}

@media (width >= 48rem) {
  .samples {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1.25rem;
  }
}
</style>
