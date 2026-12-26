<script setup lang="ts">
import { computed, useId } from 'vue'

import { useLetterEditor } from '../editor/useLetterEditor'
import { LIMITS } from '../model/draft'
import EditorPanel from './EditorPanel.vue'

const editor = useLetterEditor()
const element = computed(() =>
  editor.selected.value?.type === 'photo' ? editor.selected.value : null,
)
const id = useId()

/** The contract takes no empty words: without them, the field goes away. */
function set(field: 'caption' | 'alt', event: Event) {
  const { value } = event.target as HTMLInputElement
  if (!element.value) return
  editor.update(
    element.value.key,
    (photo) => {
      if (photo.type !== 'photo') return photo
      const next = { ...photo, [field]: value }
      if (value.trim() === '') delete next[field]
      return next
    },
    field,
  )
}
</script>

<template>
  <EditorPanel v-if="element" title="Foto" @close="editor.openPanel(null)">
    <div class="field">
      <label :for="`${id}-caption`">Pie de foto</label>
      <input
        :id="`${id}-caption`"
        type="text"
        :value="element.caption"
        :maxlength="LIMITS.captionLength"
        @input="set('caption', $event)"
      />
    </div>
    <div class="field">
      <label :for="`${id}-alt`">Qué se ve en la foto</label>
      <input
        :id="`${id}-alt`"
        type="text"
        :value="element.alt"
        :maxlength="LIMITS.altLength"
        :aria-describedby="`${id}-help`"
        @input="set('alt', $event)"
      />
      <small :id="`${id}-help`">Lo escucha quien lee la carta con un lector de pantalla.</small>
    </div>
  </EditorPanel>
</template>

<style scoped src="./fields.css" />
