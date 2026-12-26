<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { useLetterEditor } from '../editor/useLetterEditor'
import { publishProblem } from '../model/save-message'
import { toStorageError } from '../storage/errors'
import EditorDialog from './EditorDialog.vue'

/** Limits of the API. */
const PASSWORD = { min: 4, max: 128 }
const HINT_MAX = 120

const emit = defineEmits<{ close: [] }>()

const editor = useLetterEditor()
const { isEmpty, isOverflowing } = editor
const id = useId()

const wantsPassword = ref(false)
const password = ref('')
const hint = ref('')
const isPublishing = ref(false)
const problem = ref<string | null>(null)

const isPasswordReady = computed(() => !wantsPassword.value || password.value.length >= PASSWORD.min)

async function publish() {
  if (isPublishing.value) return
  if (!isPasswordReady.value) {
    problem.value = `La clave necesita ${PASSWORD.min} caracteres o más.`
    return
  }
  isPublishing.value = true
  problem.value = null
  try {
    await editor.publish(
      wantsPassword.value ? { password: password.value, hint: hint.value.trim() } : {},
    )
  } catch (error) {
    problem.value = publishProblem(toStorageError(error).kind)
  } finally {
    isPublishing.value = false
  }
}

function close() {
  if (!isPublishing.value) emit('close')
}
</script>

<template>
  <EditorDialog v-if="isEmpty" title="Tu carta está vacía" @close="close">
    <p>Escribe algo o agrega un adorno antes de publicarla.</p>
    <div class="actions">
      <button type="button" class="primary" @click="close">
        Seguir editando
      </button>
    </div>
  </EditorDialog>

  <EditorDialog v-else title="¿Publicar la carta?" @close="close">
    <form @submit.prevent="publish">
      <p>
        Al publicarla se crea su QR y ya no se podrá cambiar: ni el texto, ni los adornos, ni la
        clave.
      </p>
      <p v-if="isOverflowing" role="alert">
        Parte del texto queda fuera de la hoja y no se va a leer. Conviene acortarlo antes.
      </p>

      <label class="switch">
        <input v-model="wantsPassword" type="checkbox" />
        <span>
          Pedir una clave para abrirla
          <small v-if="!wantsPassword">Sin clave, cualquiera con el QR puede leerla.</small>
        </span>
      </label>

      <template v-if="wantsPassword">
        <div class="field">
          <label :for="`${id}-password`">Clave</label>
          <input
            :id="`${id}-password`"
            v-model="password"
            type="text"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            :maxlength="PASSWORD.max"
            :aria-describedby="`${id}-password-help`"
          />
          <small :id="`${id}-password-help`">
            {{ PASSWORD.min }} caracteres o más. Anótala: después no se puede ver ni cambiar.
          </small>
        </div>
        <div class="field">
          <label :for="`${id}-hint`">Pista (opcional)</label>
          <input
            :id="`${id}-hint`"
            v-model="hint"
            type="text"
            autocomplete="off"
            :maxlength="HINT_MAX"
            :aria-describedby="`${id}-hint-help`"
          />
          <small :id="`${id}-hint-help`">La ve cualquiera que escanee el QR.</small>
        </div>
      </template>

      <p v-if="problem" class="problem" role="alert">
        {{ problem }}
      </p>

      <div class="actions">
        <button type="button" class="secondary" :disabled="isPublishing" @click="close">
          Seguir editando
        </button>
        <button type="submit" class="primary" :disabled="isPublishing">
          {{ isPublishing ? 'Publicando…' : 'Publicar carta' }}
        </button>
      </div>
    </form>
  </EditorDialog>
</template>

<style scoped src="./fields.css" />
<style scoped src="./actions.css" />
<style scoped>
.switch {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: 0.75rem;
  padding: 0.5rem 0;
  font-weight: 600;
  cursor: pointer;
}

.switch input {
  width: 1.375rem;
  height: 1.375rem;
  margin: 0.0625rem 0 0;
  accent-color: #4a2c2a;
}

.switch small {
  display: block;
  font-size: 0.875rem;
  font-weight: 400;
}

.field {
  margin-top: 0.75rem;
}

.problem {
  margin: 1rem 0 0;
  color: #8f2f1d;
  font-weight: 600;
}
</style>
