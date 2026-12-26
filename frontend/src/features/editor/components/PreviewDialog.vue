<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'

import { LetterReveal } from '@/features/reader'

import { useLetterEditor } from '../editor/useLetterEditor'

const emit = defineEmits<{ close: [] }>()

const editor = useLetterEditor()
const { letter, kit } = editor

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const views = ref(0)

function replay() {
  views.value += 1
  dialog.value?.scrollTo({ top: 0 })
}

onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" class="preview" aria-label="Vista previa" @cancel.prevent="emit('close')">
    <!-- The bar covers part of the screen, so the envelope takes what is left. -->
    <LetterReveal
      :key="views"
      :letter="letter"
      :theme="kit"
      :photo-url="editor.photoUrl"
      stage-height="calc(100svh - 4.5rem)"
    />
    <div class="bar">
      <button type="button" class="secondary" @click="replay">
        Repetir
      </button>
      <button type="button" class="primary" @click="emit('close')">
        Seguir editando
      </button>
    </div>
  </dialog>
</template>

<style scoped src="./actions.css" />
<style scoped>
.preview {
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  padding: 0 0 4.5rem;
  border: 0;
  background: #e9dfd0;
  color: #4a2c2a;
}

.bar {
  position: fixed;
  inset: auto 0 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  background: #fbf6ec;
  box-shadow: 0 -1px 0 rgb(74 44 42 / 14%);
}
</style>
