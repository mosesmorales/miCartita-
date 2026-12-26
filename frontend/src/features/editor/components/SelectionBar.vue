<script setup lang="ts">
import { useLetterEditor } from '../editor/useLetterEditor'
import EditorButton from './EditorButton.vue'

const editor = useLetterEditor()
const { selected, isFull } = editor
</script>

<template>
  <div v-if="selected" class="bar" role="toolbar" aria-label="Elemento elegido">
    <EditorButton
      v-if="selected.type === 'text'"
      icon="edit"
      label="Escribir"
      @click="editor.openPanel('text')"
    />
    <EditorButton
      v-else-if="selected.type === 'photo'"
      icon="edit"
      label="Pie de foto"
      @click="editor.openPanel('photo')"
    />
    <EditorButton icon="adjust" label="Ajustar" @click="editor.openPanel('adjust')" />
    <EditorButton
      icon="copy"
      label="Duplicar"
      :disabled="isFull"
      @click="editor.duplicate(selected.key)"
    />
    <EditorButton icon="trash" label="Borrar" @click="editor.remove(selected.key)" />
    <EditorButton icon="check" label="Listo" @click="editor.select(null)" />
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  justify-content: space-evenly;
  padding: 0.25rem 0.5rem;
}
</style>
