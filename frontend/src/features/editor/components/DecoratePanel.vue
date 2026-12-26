<script setup lang="ts">
import { computed } from 'vue'

import { DecorateButton } from '@/features/decorate'

import { useLetterEditor } from '../editor/useLetterEditor'
import EditorPanel from './EditorPanel.vue'

const editor = useLetterEditor()
const { letter, kit } = editor

const hasDecoration = computed(() =>
  letter.value.elements.some((element) => 'auto' in element && element.auto),
)
</script>

<template>
  <EditorPanel title="Decorar" @close="editor.openPanel(null)">
    <DecorateButton :letter="letter" :theme="kit.theme" @decorate="editor.decorate" />
    <button v-if="hasDecoration" type="button" class="remove" @click="editor.decorate([])">
      Quitar los adornos automáticos
    </button>
  </EditorPanel>
</template>

<style scoped>
.remove {
  justify-self: start;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: 1rem system-ui, sans-serif;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
</style>
