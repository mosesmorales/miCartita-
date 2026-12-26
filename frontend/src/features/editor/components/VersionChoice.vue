<script setup lang="ts">
import type { Letter } from '@/shared/contracts'
import { LetterCanvas } from '@/shared/letter-canvas'
import { getTheme } from '@/shared/themes'

const props = defineProps<{
  onDevice: Letter
  saved: Letter
  photoUrl: (photoId: string) => string | undefined
}>()
const emit = defineEmits<{ choose: [version: 'device' | 'saved'] }>()

const versions = [
  { id: 'device', label: 'La de este dispositivo', letter: props.onDevice },
  { id: 'saved', label: 'La que se guardó después', letter: props.saved },
] as const
</script>

<template>
  <div class="versions">
    <button v-for="{ id, label, letter } in versions" :key="id" type="button" @click="emit('choose', id)">
      <span class="sheet" aria-hidden="true">
        <LetterCanvas
          :letter="letter"
          :theme="getTheme(letter.theme.id, letter.theme.version)"
          :photo-url="photoUrl"
        />
      </span>
      {{ label }}
    </button>
  </div>
</template>

<style scoped>
.versions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  width: min(100%, 26rem);
}

button {
  display: grid;
  grid-template-rows: 14rem auto;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid #4a2c2a;
  border-radius: 0.625rem;
  background: #fbf6ec;
  color: inherit;
  font: 600 1rem / 1.25 system-ui, sans-serif;
  cursor: pointer;
}

.sheet {
  overflow: hidden;
  box-shadow: 0 1px 4px rgb(60 40 20 / 30%);
}
</style>
