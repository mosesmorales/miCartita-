<script setup lang="ts">
import { computed, useId } from 'vue'

import { useLetterEditor } from '../editor/useLetterEditor'
import { canStretch, scaleElement } from '../gestures/placement'
import { snapRotation } from '../gestures/transform'
import { LIMITS, type Step } from '../model/draft'
import EditorPanel from './EditorPanel.vue'

const ORDER: { step: Step; label: string }[] = [
  { step: 'back', label: 'Al fondo' },
  { step: 'backward', label: 'Atrás' },
  { step: 'forward', label: 'Adelante' },
  { step: 'front', label: 'Al frente' },
]

const editor = useLetterEditor()
const { selected, draft } = editor
const id = useId()

const position = computed(() =>
  draft.value.elements.findIndex((element) => element.key === selected.value?.key),
)
const isLast = computed(() => position.value === draft.value.elements.length - 1)

const valueOf = (event: Event) => Number((event.target as HTMLInputElement).value)

function resize(event: Event) {
  const width = valueOf(event)
  editor.update(
    selected.value!.key,
    (element) => scaleElement(element, width / element.width),
    'size',
  )
}

function stretch(event: Event) {
  const width = valueOf(event)
  editor.update(selected.value!.key, (element) => ({ ...element, width }), 'width')
}

function rotate(event: Event) {
  const rotation = snapRotation(valueOf(event))
  editor.update(selected.value!.key, (element) => ({ ...element, rotation }), 'rotation')
}
</script>

<template>
  <EditorPanel v-if="selected" title="Ajustar" @close="editor.openPanel(null)">
    <div v-if="canStretch(selected)" class="field inline">
      <label :for="`${id}-width`">{{ selected.type === 'tape' ? 'Largo' : 'Ancho' }}</label>
      <input
        :id="`${id}-width`"
        type="range"
        :min="LIMITS.minWidth * 2"
        max="1"
        step="0.005"
        :value="selected.width"
        @input="stretch"
      />
    </div>
    <div v-else class="field inline">
      <label :for="`${id}-size`">Tamaño</label>
      <input
        :id="`${id}-size`"
        type="range"
        :min="LIMITS.minWidth"
        max="1"
        step="0.005"
        :value="selected.width"
        @input="resize"
      />
    </div>

    <div class="field inline">
      <label :for="`${id}-rotation`">Giro</label>
      <input
        :id="`${id}-rotation`"
        type="range"
        min="-180"
        max="180"
        step="1"
        :value="selected.rotation"
        :aria-valuetext="`${Math.round(selected.rotation)} grados`"
        @input="rotate"
      />
    </div>

    <div class="field inline">
      <span class="label">Orden</span>
      <div class="choices" role="group" aria-label="Orden">
        <button
          v-for="{ step, label } in ORDER"
          :key="step"
          type="button"
          :disabled="step === 'back' || step === 'backward' ? position === 0 : isLast"
          @click="editor.reorder(selected.key, step)"
        >
          {{ label }}
        </button>
      </div>
    </div>
  </EditorPanel>
</template>

<style scoped src="./fields.css" />
<style scoped>
.panel {
  gap: 0.375rem;
}

.choices button {
  padding: 0;
}
</style>
