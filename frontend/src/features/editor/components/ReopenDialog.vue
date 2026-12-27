<script setup lang="ts">
import { ref } from 'vue'

import { reopenProblem } from '../model/save-message'
import { toStorageError } from '../storage/errors'
import EditorDialog from './EditorDialog.vue'

const props = defineProps<{
  /** Takes the letter back to draft. The dialog stays open if it fails. */
  reopen: () => Promise<void>
}>()
const emit = defineEmits<{ close: [] }>()

const isReopening = ref(false)
const problem = ref<string | null>(null)

async function confirm() {
  if (isReopening.value) return
  isReopening.value = true
  problem.value = null
  try {
    await props.reopen()
  } catch (error) {
    problem.value = reopenProblem(toStorageError(error).kind)
  } finally {
    isReopening.value = false
  }
}

function close() {
  if (!isReopening.value) emit('close')
}
</script>

<template>
  <EditorDialog title="¿Volver a editar la carta?" @close="close">
    <p>
      Mientras la editas, nadie más puede abrirla: ni con el enlace ni con el QR. Cuando la publiques
      otra vez, el mismo QR mostrará la versión nueva.
    </p>
    <p v-if="problem" class="problem" role="alert">
      {{ problem }}
    </p>
    <div class="actions">
      <button type="button" class="secondary" :disabled="isReopening" @click="close">
        Dejarla publicada
      </button>
      <button type="button" class="primary" :disabled="isReopening" @click="confirm">
        {{ isReopening ? 'Abriendo…' : 'Editar la carta' }}
      </button>
    </div>
  </EditorDialog>
</template>

<style scoped src="./actions.css" />
<style scoped>
.problem {
  color: #8f2f1d;
  font-weight: 600;
}
</style>
