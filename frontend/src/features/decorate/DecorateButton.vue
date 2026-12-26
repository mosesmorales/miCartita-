<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type { Letter, LetterElement, Theme } from '@/shared/contracts'
import { decorate, isOrnament, replaceOrnaments, type Intensity } from './decorate'

const props = defineProps<{
  letter: Letter
  theme: Theme
}>()

const emit = defineEmits<{
  /** Every element of the letter, already decorated, to save as a single step. */
  decorate: [elements: LetterElement[]]
}>()

const INTENSITIES: { value: Intensity; label: string }[] = [
  { value: 'simple', label: 'Sencilla' },
  { value: 'normal', label: 'Normal' },
  { value: 'lavish', label: 'Muy decorada' },
]

const groupName = useId()
const intensity = ref<Intensity>('normal')
const hasNoRoom = ref(false)
const isDecorated = computed(() => props.letter.elements.some(isOrnament))

// After any change there may be room again. Deep, because the letter may be edited in place.
watch(
  () => props.letter,
  () => {
    hasNoRoom.value = false
  },
  { deep: true },
)

function decorateLetter() {
  const seed = Math.floor(Math.random() * 2 ** 32)
  const ornaments = decorate(props.letter, props.theme, seed, intensity.value)
  hasNoRoom.value = ornaments.length === 0
  if (ornaments.length > 0) emit('decorate', replaceOrnaments(props.letter, ornaments))
}
</script>

<template>
  <div class="decorate">
    <fieldset>
      <legend>¿Qué tan decorada?</legend>
      <label v-for="{ value, label } in INTENSITIES" :key="value">
        <input v-model="intensity" type="radio" :name="groupName" :value="value" />
        <span>{{ label }}</span>
      </label>
    </fieldset>

    <button type="button" @click="decorateLetter">
      {{ isDecorated ? 'Probar de nuevo' : 'Decórala por mí' }}
    </button>

    <p role="status">
      <template v-if="hasNoRoom">
        No hay espacio libre para adornos. Alarga la hoja o acorta el texto.
      </template>
    </p>
  </div>
</template>

<style scoped>
.decorate {
  --ink: #4a2c2a;
  --paper: #fffaf0;

  display: grid;
  gap: 0.75rem;
  max-width: 24rem;
  color: var(--ink);
  font-size: 1rem;
}

fieldset {
  display: flex;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  margin-bottom: 0.375rem;
  padding: 0;
}

label {
  position: relative;
  flex: 1 1 auto;
}

/* The radio covers its label, so the keyboard and screen readers still find it. */
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

label span {
  display: grid;
  place-items: center;
  min-height: 2.75rem;
  padding: 0 0.75rem;
  border: 1px solid var(--ink);
  background: var(--paper);
  white-space: nowrap;
}

label + label span {
  border-left: 0;
}

label:first-of-type span {
  border-radius: 0.5rem 0 0 0.5rem;
}

label:last-of-type span {
  border-radius: 0 0.5rem 0.5rem 0;
}

input:checked + span {
  background: var(--ink);
  color: var(--paper);
}

input:focus-visible + span {
  z-index: 1;
  outline: 3px solid #b5543f;
  outline-offset: 3px;
}

button {
  min-height: 3rem;
  padding: 0 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: var(--ink);
  color: var(--paper);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  background: #5f3a37;
}

p {
  margin: 0;
}

p:empty {
  display: none;
}
</style>
