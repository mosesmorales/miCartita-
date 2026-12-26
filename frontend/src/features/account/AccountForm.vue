<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useAccount, type Field, type Refusal } from './account'
import AccountField from './AccountField.vue'

const props = defineProps<{ mode: 'sign-in' | 'sign-up' }>()

const emit = defineEmits<{ done: []; refused: [] }>()

/** Who the letter is from, for the envelope. */
const name = defineModel<string>('name', { required: true })
const email = defineModel<string>('email', { required: true })
const password = ref('')

const store = useAccount()
const isNew = computed(() => props.mode === 'sign-up')
const sending = ref(false)
const refusal = ref<Refusal>({ message: '', fields: {} })

const fields = {
  name: useTemplateRef('nameField'),
  email: useTemplateRef('emailField'),
  password: useTemplateRef('passwordField'),
}

async function send() {
  if (sending.value) return
  refusal.value = { message: '', fields: missing() }
  if (Object.keys(refusal.value.fields).length === 0) {
    sending.value = true
    const problem = await (isNew.value
      ? store.signUp({ name: name.value, email: email.value, password: password.value })
      : store.signIn({ email: email.value, password: password.value }))
    if (!problem) {
      emit('done')
      return // The button stays still while the envelope closes.
    }
    sending.value = false
    refusal.value = problem
  }
  emit('refused')
  await nextTick()
  const first = (['name', 'email', 'password'] as const).find((field) => refusal.value.fields[field])
  fields[first ?? 'password'].value?.focus()
}

function missing(): Refusal['fields'] {
  const found: Partial<Record<Field, string>> = {}
  if (isNew.value && !name.value.trim()) found.name = 'Escribe tu nombre.'
  if (!email.value.trim()) found.email = 'Escribe tu correo.'
  if (!password.value) found.password = 'Escribe tu contraseña.'
  return found
}
</script>

<template>
  <form novalidate @submit.prevent="send">
    <AccountField
      v-if="isNew"
      ref="nameField"
      v-model="name"
      label="Tu nombre"
      autocomplete="name"
      :maxlength="60"
      :problem="refusal.fields.name"
      help="Con el que firmas tus cartas."
    />
    <AccountField
      ref="emailField"
      v-model="email"
      label="Correo"
      type="email"
      :autocomplete="isNew ? 'email' : 'username'"
      :maxlength="150"
      :problem="refusal.fields.email"
    />
    <AccountField
      ref="passwordField"
      v-model="password"
      label="Contraseña"
      type="password"
      :autocomplete="isNew ? 'new-password' : 'current-password'"
      :maxlength="128"
      :problem="refusal.fields.password"
      :help="isNew ? 'De 8 caracteres o más.' : ''"
    />
    <p class="refusal" role="alert" v-text="refusal.message" />
    <button type="submit" :aria-disabled="sending">
      <template v-if="isNew">
        {{ sending ? 'Creando tu cuenta…' : 'Crear mi cuenta' }}
      </template>
      <template v-else>
        {{ sending ? 'Entrando…' : 'Entrar' }}
      </template>
    </button>
  </form>
</template>

<style scoped>
form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.875rem;
}

.refusal {
  margin: 0;
  color: #9a3b28;
  font-weight: 600;
}

.refusal:empty {
  display: none;
}

button {
  min-height: 3.125rem;
  margin-top: 0.25rem;
  padding: 0 1.5rem;
  color: #fbf3e4;
  font: 600 1.0625rem system-ui, sans-serif;
  background: #4a2c2a;
  border: 0;
  border-radius: 0.5rem;
  cursor: pointer;
}

button:hover {
  background: #613b38;
}

button[aria-disabled='true'] {
  opacity: 0.7;
  cursor: progress;
}
</style>
