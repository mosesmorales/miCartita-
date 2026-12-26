<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import { unlockLetter, type OpenLetter, type Unlocking } from './letters'
import NoteScreen from './NoteScreen.vue'

const props = defineProps<{ slug: string; theme: ThemeKit; hint: string }>()
const emit = defineEmits<{ unlocked: [letter: OpenLetter] }>()

const id = useId()
const field = useTemplateRef('field')
const password = ref('')
const asking = ref(false)
const answer = ref<Unlocking>()

const problem = computed(() => {
  switch (answer.value?.state) {
    case 'wrong':
      return 'Esa no es la clave. Fíjate en las mayúsculas e intenta otra vez.'
    case 'blocked':
      return `Fueron muchos intentos. Prueba otra vez en ${wait(answer.value.minutes)}.`
    case 'offline':
      return 'No hay conexión. Intenta otra vez cuando vuelva el internet.'
    case 'missing':
    case 'failed':
      return 'No pudimos revisar la clave. Intenta otra vez en un momento.'
    default:
      return ''
  }
})

/** Rounded up, so that nobody comes back too early. */
function wait(minutes: number): string {
  const hours = Math.ceil(minutes / 60)
  if (minutes < 60) return minutes === 1 ? 'un minuto' : `${minutes} minutos`
  return hours === 1 ? 'una hora' : `${hours} horas`
}

async function unlock() {
  asking.value = true
  answer.value = undefined
  const result = await unlockLetter(props.slug, password.value)
  asking.value = false
  if (result.state === 'open') {
    emit('unlocked', result)
    return
  }
  answer.value = result
  // The answer pushes the field down. This brings it back into view, ready to try again. Focus alone
  // does not scroll to a field that already had it.
  await nextTick()
  field.value?.focus()
  field.value?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <NoteScreen :theme="theme" title="Esta carta tiene clave">
    <p v-if="hint">
      Pista: {{ hint }}
    </p>
    <form @submit.prevent="unlock">
      <!-- Above the field, because the keyboard of the phone covers what is below it. -->
      <div class="heading">
        <label :for="`${id}-password`">Clave</label>
        <p :id="`${id}-problem`" role="alert">
          {{ problem }}
        </p>
      </div>
      <!-- Not a password field: nobody has an account here, so the browser must not offer to
           save it, and it is easier to type a word that can be seen. -->
      <input
        :id="`${id}-password`"
        ref="field"
        v-model="password"
        type="text"
        maxlength="128"
        required
        autocomplete="off"
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="go"
        :aria-invalid="answer?.state === 'wrong'"
        :aria-describedby="`${id}-problem`"
      />
      <button class="note-button" type="submit" :disabled="asking">
        {{ asking ? 'Abriendo…' : 'Abrir la carta' }}
      </button>
    </form>
  </NoteScreen>
</template>

<style scoped>
form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
  width: 100%;
}

.heading {
  grid-column: 1 / -1;
  text-align: start;
}

input {
  min-width: 0;
  height: 3rem;
  padding: 0 0.875rem;
  color: var(--ink);
  font: 1.0625rem system-ui, sans-serif;
  background: var(--envelope);
  border: 1.5px solid var(--ink);
  border-radius: 0.5rem;
  scroll-margin: 1rem;
}

input[aria-invalid='true'] {
  border-width: 3px;
}
</style>
