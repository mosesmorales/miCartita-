<script setup lang="ts">
import { computed } from 'vue'

import { useLetterEditor } from '../editor/useLetterEditor'
import { LIMITS } from '../model/draft'
import EditorPanel from './EditorPanel.vue'

const LENGTH_STEP = 0.25

const editor = useLetterEditor()
const { draft, themes, shortestSheet } = editor

const canGrow = computed(() => draft.value.sheetRatio < LIMITS.sheetRatio.max)
const canShrink = computed(() => draft.value.sheetRatio > shortestSheet.value + 0.001)

function shorten() {
  editor.setSheetRatio(Math.max(draft.value.sheetRatio - LENGTH_STEP, shortestSheet.value))
}
</script>

<template>
  <EditorPanel title="Papel" @close="editor.openPanel(null)">
    <div class="themes" role="group" aria-label="Tema">
      <button
        v-for="option in themes"
        :key="option.theme.id"
        type="button"
        class="theme"
        :aria-pressed="option.theme.id === draft.theme.id"
        :style="{
          color: option.theme.ink,
          background: `${option.theme.paper.color} url('${option.textureUrl}')`,
          fontFamily: `'${option.theme.font}', cursive`,
        }"
        @click="editor.setTheme(option)"
      >
        <img :src="option.stickerUrls[option.theme.stickers[0]]" alt="" />
        {{ option.theme.name }}
      </button>
    </div>

    <div class="length" role="group" aria-label="Largo de la hoja">
      <span>Largo de la hoja</span>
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
  </EditorPanel>
</template>

<style scoped>
.themes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.theme {
  display: grid;
  justify-items: center;
  align-content: space-between;
  gap: 0.5rem;
  min-height: 7rem;
  padding: 0.75rem 0.375rem 0.625rem;
  border: 0;
  border-radius: 0.125rem;
  font-size: 1.1875rem;
  line-height: 1.05;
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
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 0.5rem;
}

.length button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid rgb(74 44 42 / 35%);
  border-radius: 0.625rem;
  background: none;
  color: inherit;
  font: 500 1rem system-ui, sans-serif;
  cursor: pointer;
}

.length button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
