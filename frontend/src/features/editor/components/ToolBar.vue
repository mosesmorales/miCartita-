<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useLetterEditor, type Panel } from '../editor/useLetterEditor'
import EditorButton from './EditorButton.vue'

const editor = useLetterEditor()
const { panel, isFull, isAddingPhoto } = editor

const picker = useTemplateRef<HTMLInputElement>('picker')

function toggle(next: Panel) {
  editor.openPanel(panel.value === next ? null : next)
}

async function onPicked() {
  const input = picker.value!
  const file = input.files?.[0]
  // Choosing the same photo again has to count as a change.
  input.value = ''
  if (file) await editor.addPhoto(file)
}
</script>

<template>
  <div class="toolbar" role="toolbar" aria-label="Agregar a la carta">
    <EditorButton
      icon="paper"
      label="Papel"
      :pressed="panel === 'paper'"
      @click="toggle('paper')"
    />
    <EditorButton icon="text" label="Texto" :disabled="isFull" @click="editor.addText()" />
    <EditorButton
      icon="sticker"
      label="Stickers"
      :pressed="panel === 'stickers'"
      :disabled="isFull"
      @click="toggle('stickers')"
    />
    <EditorButton icon="tape" label="Cinta" :disabled="isFull" @click="editor.addTape()" />
    <EditorButton
      icon="photo"
      :label="isAddingPhoto ? 'Abriendo…' : 'Foto'"
      :disabled="isFull || isAddingPhoto"
      @click="picker?.click()"
    />
    <EditorButton
      icon="decorate"
      label="Decorar"
      :pressed="panel === 'decorate'"
      @click="toggle('decorate')"
    />
    <input
      ref="picker"
      type="file"
      accept="image/*"
      aria-label="Elegir una foto"
      hidden
      @change="onPicked"
    />
  </div>
</template>

<style scoped>
.toolbar {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  padding: 0.25rem;
}
</style>
