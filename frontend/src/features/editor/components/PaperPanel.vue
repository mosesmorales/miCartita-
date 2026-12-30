<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue'

import type { ThemeKit } from '@/shared/themes'

import { useLetterEditor } from '../editor/useLetterEditor'
import { LIMITS } from '../model/draft'
import { fitsOccasion, occasions, type Occasion } from '../model/occasions'
import EditorPanel from './EditorPanel.vue'

const LENGTH_STEP = 0.25

const editor = useLetterEditor()
const { draft, themes, shortestSheet } = editor

const occasion = ref<Occasion | null>(null)
const shown = computed(() => themes.filter(({ theme }) => fitsOccasion(theme.id, occasion.value)))

const list = useTemplateRef<HTMLElement>('list')
onMounted(showChosen)

async function filter(next: Occasion | null, { currentTarget }: Event) {
  ;(currentTarget as Element).scrollIntoView?.({ block: 'nearest', inline: 'center' })
  occasion.value = next
  await nextTick()
  showChosen()
}

/** The paper of the letter can be far down the list. Out of this occasion, the list starts over. */
function showChosen() {
  const paper = list.value?.querySelector('[aria-pressed=true]') ?? list.value?.firstElementChild
  paper?.scrollIntoView?.({ block: 'nearest' })
}

/** Every paper brings its own font and texture, and they download once someone sees that paper. */
const seen = reactive(new Set<string>())
const observer =
  typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver((entries) => {
        for (const { isIntersecting, target } of entries) if (isIntersecting) see(target)
      })
const vPaper = {
  mounted: (element: Element) => (observer ? observer.observe(element) : see(element)),
  beforeUnmount: (element: Element) => observer?.unobserve(element),
}
onBeforeUnmount(() => observer?.disconnect())

function see(element: Element) {
  seen.add((element as HTMLElement).dataset.id!)
  observer?.unobserve(element)
}

function look({ theme, textureUrl }: ThemeKit) {
  const isSeen = seen.has(theme.id)
  return {
    color: theme.ink,
    background: isSeen ? `${theme.paper.color} url('${textureUrl}')` : theme.paper.color,
    fontFamily: isSeen ? `'${theme.font}', cursive` : undefined,
  }
}

const canGrow = computed(() => draft.value.sheetRatio < LIMITS.sheetRatio.max)
const canShrink = computed(() => draft.value.sheetRatio > shortestSheet.value + 0.001)

function shorten() {
  editor.setSheetRatio(Math.max(draft.value.sheetRatio - LENGTH_STEP, shortestSheet.value))
}
</script>

<template>
  <EditorPanel title="Papel" @close="editor.openPanel(null)">
    <template #actions>
      <div class="length" role="group" aria-label="Largo de la hoja">
        <button type="button" :disabled="!canShrink" @click="shorten">
          Recortar
        </button>
        <button
          type="button"
          :disabled="!canGrow"
          @click="editor.setSheetRatio(draft.sheetRatio + LENGTH_STEP)"
        >
          Alargar
        </button>
      </div>
    </template>
    <template #filters>
      <div class="occasions" role="group" aria-label="Ocasión">
        <button type="button" :aria-pressed="!occasion" @click="filter(null, $event)">
          Todos
        </button>
        <button
          v-for="option in occasions"
          :key="option"
          type="button"
          :aria-pressed="option === occasion"
          @click="filter(option, $event)"
        >
          {{ option }}
        </button>
      </div>
    </template>

    <div ref="list" class="themes" role="group" aria-label="Tema">
      <button
        v-for="option in shown"
        :key="option.theme.id"
        v-paper
        type="button"
        class="theme"
        :data-id="option.theme.id"
        :aria-pressed="option.theme.id === draft.theme.id"
        :style="look(option)"
        @click="editor.setTheme(option)"
      >
        <img
          :src="option.stickerUrls[option.theme.stickers[0]]"
          alt=""
          width="44"
          height="44"
          loading="lazy"
        />
        {{ option.theme.name }}
      </button>
    </div>
  </EditorPanel>
</template>

<style scoped>
.occasions {
  display: flex;
  gap: 0.5rem;
  margin: 0 -1rem;
  padding: 0.25rem 1rem 0.625rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.occasions button {
  flex: none;
  min-height: 2.75rem;
  padding: 0 0.8125rem;
  border: 1px solid rgb(74 44 42 / 35%);
  border-radius: 1.375rem;
  background: none;
  color: inherit;
  font: 500 1rem system-ui, sans-serif;
  cursor: pointer;
}

.occasions button[aria-pressed='true'] {
  border-color: #8f3b29;
  background: #8f3b29;
  color: #fff;
}

/* A mouse cannot swipe, and here there is room for all of them. */
@container (width >= 56rem) {
  .occasions {
    flex-wrap: wrap;
  }
}

.themes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.625rem;
}

.theme {
  display: grid;
  justify-items: center;
  align-content: space-between;
  gap: 0.5rem;
  min-height: 7rem;
  scroll-margin: 7.5rem 0 1rem;
  padding: 0.75rem 0.25rem 0.625rem;
  border: 0;
  border-radius: 0.125rem;
  font-size: 1rem;
  line-height: 1.15;
  box-shadow: 0 1px 4px rgb(60 40 20 / 30%);
  cursor: pointer;
}

.theme[aria-pressed='true'] {
  outline: 3px solid #b5543f;
  outline-offset: 2px;
}

.theme img {
  width: 2.75rem;
  height: 2.75rem;
}

.length {
  display: flex;
  gap: 0.5rem;
}

.length button {
  min-height: 2.75rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.625rem;
  background: rgb(74 44 42 / 8%);
  color: inherit;
  font: 500 0.9375rem system-ui, sans-serif;
  cursor: pointer;
}

.length button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
