<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'

import type { TextElement } from '@/shared/contracts'

import { useLetterEditor } from '../editor/useLetterEditor'
import { isText, LIMITS } from '../model/draft'
import EditorIcon from './EditorIcon.vue'
import EditorPanel from './EditorPanel.vue'

const ALIGNMENTS = [
  { value: 'left', label: 'A la izquierda' },
  { value: 'center', label: 'Al centro' },
  { value: 'right', label: 'A la derecha' },
] as const

const editor = useLetterEditor()
const { isOverflowing } = editor
const element = computed(() => (isText(editor.selected.value) ? editor.selected.value : null))

const area = useTemplateRef<HTMLTextAreaElement>('area')
onMounted(() => {
  const end = area.value?.value.length ?? 0
  area.value?.focus({ preventScroll: true })
  area.value?.setSelectionRange(end, end)
  followCaret()
})

function followCaret() {
  editor.caret.value = area.value?.selectionEnd ?? 0
}

function write(event: Event) {
  set({ text: valueOf(event) }, 'text')
  followCaret()
}

function set(change: Partial<TextElement>, mergeKey?: string) {
  if (!element.value) return
  editor.update(element.value.key, (text) => (isText(text) ? { ...text, ...change } : text), mergeKey)
}

const valueOf = (event: Event) => (event.target as HTMLInputElement | HTMLTextAreaElement).value
</script>

<template>
  <EditorPanel v-if="element" title="Escribe" @close="editor.openPanel(null)">
    <div class="field">
      <textarea
        ref="area"
        aria-label="Texto"
        rows="3"
        :value="element.text"
        :placeholder="element.hint"
        :maxlength="LIMITS.textLength"
        @input="write"
        @keyup="followCaret"
        @pointerup="followCaret"
      />
      <small v-if="isOverflowing" role="alert">
        La hoja ya llegó a su largo máximo y parte del texto queda fuera. Acórtalo o usa letra más
        chica.
      </small>
    </div>

    <div class="row">
      <div class="size">
        <span aria-hidden="true">A</span>
        <input
          type="range"
          aria-label="Tamaño de la letra"
          :min="LIMITS.fontSize.min"
          :max="LIMITS.fontSize.max"
          step="0.001"
          :value="element.fontSize"
          @input="set({ fontSize: Number(valueOf($event)) }, 'font-size')"
        />
        <span aria-hidden="true">A</span>
      </div>
      <div class="choices" role="group" aria-label="Alineación">
        <button
          v-for="{ value, label } in ALIGNMENTS"
          :key="value"
          type="button"
          :aria-label="label"
          :title="label"
          :aria-pressed="(element.align ?? 'left') === value"
          @click="set({ align: value })"
        >
          <EditorIcon :name="value" />
        </button>
      </div>
    </div>
  </EditorPanel>
</template>

<style scoped src="./fields.css" />
<style scoped>
.size {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
}

.size span:last-child {
  font-size: 1.375rem;
}

.size input {
  width: 100%;
  min-width: 0;
  height: 2.75rem;
  margin: 0;
  accent-color: #b5543f;
}

@container (width >= 56rem) {
  textarea {
    height: 16rem;
  }
}

.row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 1rem;
}
</style>
