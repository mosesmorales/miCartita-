<script setup lang="ts">
import { useLetterEditor } from '../editor/useLetterEditor'
import { saveLabel } from '../model/save-message'
import EditorButton from './EditorButton.vue'

const emit = defineEmits<{ preview: []; publish: [] }>()

const editor = useLetterEditor()
const { saveState, canUndo, canRedo, isEmpty } = editor
</script>

<template>
  <header class="top">
    <slot name="back" />
    <p v-if="editor.storage.persistent" class="status" role="status">
      <template v-if="!isEmpty || saveState.status === 'failed'">
        {{ saveLabel(saveState) }}
        <small v-if="saveState.status === 'saved'">en tu cuenta</small>
      </template>
    </p>
    <span v-else class="status" />
    <EditorButton
      icon="undo"
      label="Deshacer"
      compact
      :disabled="!canUndo"
      @click="editor.undo()"
    />
    <EditorButton
      icon="redo"
      label="Rehacer"
      compact
      :disabled="!canRedo"
      @click="editor.redo()"
    />
    <EditorButton icon="preview" label="Vista previa" compact @click="emit('preview')" />
    <button type="button" class="publish" @click="emit('publish')">
      Publicar
    </button>
  </header>
</template>

<style scoped>
.top {
  display: flex;
  align-items: center;
  min-height: 3.5rem;
  padding: 0.25rem 0.75rem 0.25rem 0.5rem;
}

.status {
  flex: 1;
  min-width: 0;
  margin: 0 0.125rem;
  overflow: hidden;
  font-size: 0.8125rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status small {
  display: block;
  overflow: hidden;
  font-size: 0.75rem;
  text-overflow: ellipsis;
}

@container (width >= 40rem) {
  .status small {
    display: inline;
    font-size: inherit;
  }
}

.publish {
  min-height: 2.75rem;
  margin-left: 0.375rem;
  padding: 0 1rem;
  border: 0;
  border-radius: 0.625rem;
  background: #4a2c2a;
  color: #fbf3e4;
  font: 600 1rem system-ui, sans-serif;
  cursor: pointer;
}
</style>
