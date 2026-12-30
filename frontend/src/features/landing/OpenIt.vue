<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { publicUrl, ThemedQr } from '@/features/qr'
import { LetterReveal } from '@/features/reader'
import { exampleLetters, examplePhotoUrl } from '@/shared/contracts'
import { paletteOf } from '@/shared/envelope'
import { getLatestThemes } from '@/shared/themes'
import { useArrival } from './motion'

const papers = getLatestThemes().flatMap((kit) => {
  const { id, version } = kit.theme
  const letter = exampleLetters.find(({ theme }) => theme.id === id && theme.version === version)
  return letter ? [{ id, kit, letter }] : []
})

/** The dark one comes first, because it looks the least like the rest of the page. */
const chosenId = ref(papers.find(({ id }) => id === 'noche-estrellada')?.id ?? papers[0]!.id)
const paper = computed(() => papers.find(({ id }) => id === chosenId.value)!)
const look = computed(() => {
  const { desk, ink } = paletteOf(paper.value.kit.theme)
  return { backgroundColor: desk, color: ink, '--ring': ink }
})

/** Closes the envelope again. */
const round = ref(0)
const isOpen = ref(false)
function close() {
  isOpen.value = false
  round.value += 1
}

const section = useTemplateRef('section')
const isNear = useArrival(section, '60% 0px')

/** Every paper brings its own font, so none of them downloads until someone comes near. */
function swatch({ kit: { theme, textureUrl } }: (typeof papers)[number]) {
  const colors = { color: theme.ink, backgroundColor: theme.paper.color }
  if (!isNear.value) return colors
  return {
    ...colors,
    background: `url("${textureUrl}") 50% / 12rem, ${theme.paper.color}`,
    fontFamily: `"${theme.font}", cursive`,
  }
}
</script>

<template>
  <section ref="section" class="open-it" :style="look" aria-labelledby="open-title">
    <div class="inner">
      <div class="words">
        <h2 id="open-title">
          Ahora ábrela tú
        </h2>
        <p>Esto ve quien escanea tu QR. Cambia de papel y cambian con él el sobre, la letra y el sello.</p>

        <fieldset>
          <legend>Papel</legend>
          <div class="papers">
            <label v-for="option in papers" :key="option.id">
              <input
                v-model="chosenId"
                type="radio"
                name="paper"
                :value="option.id"
                @change="isOpen = false"
              />
              <span :style="swatch(option)">{{ option.kit.theme.name }}</span>
            </label>
          </div>
        </fieldset>
      </div>

      <div class="screen">
        <LetterReveal
          v-if="isNear"
          :key="`${paper.id}-${round}`"
          :letter="paper.letter"
          :theme="paper.kit"
          :photo-url="examplePhotoUrl"
          stage-height="var(--screen)"
          plain
          @opened="isOpen = true"
        />
        <button v-if="isOpen" type="button" class="close" @click="close">
          Cerrar el sobre
        </button>
      </div>

      <figure class="qr">
        <ThemedQr v-if="isNear" :kit="paper.kit" :url="publicUrl('/demo')" />
        <figcaption>Y este es el QR de ese papel. Es de muestra: abre la carta de ejemplo.</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.open-it {
  --screen: min(74svh, 40rem);

  padding: clamp(4rem, 14vw, 7rem) 0 clamp(4rem, 14vw, 6rem);
}

.words {
  padding: 0 1.5rem;
}

h2 {
  margin: 0;
  font: 500 clamp(3.25rem, 13vw, 4.75rem) / 0.95 Caveat, cursive;
}

.words p {
  max-width: 30rem;
  margin: 0.875rem 0 0;
  font-size: 1.125rem;
  text-wrap: pretty;
}

fieldset {
  min-width: 0;
  margin: 1.5rem 0 0;
  padding: 0;
  border: 0;
}

legend {
  padding: 0;
  font-weight: 600;
}

/* Three rows to swipe through, so that the envelope stays close to the papers. */
.papers {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(3, auto);
  gap: 0.75rem;
  margin: 0 -1.5rem;
  padding: 0.625rem 1.5rem 1rem;
  overflow-x: auto;
  scroll-padding: 0 1.5rem;
  scrollbar-width: none;
}

label {
  position: relative;
}

/* The radio covers its label, so the keyboard and screen readers still find it. */
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

label span {
  display: grid;
  place-items: center;
  min-height: 3rem;
  padding: 0 1rem;
  font-size: 1.25rem;
  white-space: nowrap;
  box-shadow: 0 1px 2px rgb(0 0 0 / 24%), 0 4px 12px rgb(0 0 0 / 18%);
}

input:checked + span {
  outline: 2.5px solid var(--ring);
  outline-offset: 3px;
}

input:focus-visible + span {
  outline: 3px solid #b5543f;
  outline-offset: 3px;
}

.screen {
  margin-top: 1.5rem;
}

.close {
  display: block;
  min-height: 2.75rem;
  margin: 1.5rem auto 0;
  padding: 0 1.25rem;
  color: inherit;
  font: 600 1rem system-ui, sans-serif;
  background: none;
  border: 1.5px solid currentcolor;
  border-radius: 0.5rem;
  cursor: pointer;
}

.qr {
  display: grid;
  grid-template-columns: 8.5rem minmax(0, 1fr);
  gap: 1.25rem;
  align-items: center;
  max-width: 26rem;
  margin: 2rem auto 0;
  padding: 0 1.5rem;
}

.qr figcaption {
  text-wrap: pretty;
}

@media (min-width: 60rem) {
  .inner {
    display: grid;
    grid-template-areas:
      'words screen'
      'qr screen';
    grid-template-rows: 1fr auto;
    grid-template-columns: minmax(0, 1fr) 27rem;
    gap: 0 5rem;
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 2rem;
  }

  .words {
    grid-area: words;
    align-self: end;
    padding: 0;
  }

  .words p {
    font-size: 1.25rem;
  }

  .papers {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0.625rem 0 0;
    overflow: visible;
  }

  .screen {
    grid-area: screen;
    margin: 0;
  }

  .qr {
    grid-area: qr;
    grid-template-columns: 11rem minmax(0, 15rem);
    align-self: start;
    max-width: none;
    margin: 2.5rem 0 0;
    padding: 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .open-it {
    transition: background-color 700ms, color 700ms;
  }
}
</style>
