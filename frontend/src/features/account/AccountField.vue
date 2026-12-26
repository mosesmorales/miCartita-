<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'

const props = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password'
  autocomplete: string
  maxlength: number
  /** What to correct. */
  problem?: string
  /** What to know before writing. */
  help?: string
}>()

const value = defineModel<string>({ required: true })

const id = useId()
const input = useTemplateRef('input')
defineExpose({ focus: () => input.value?.focus() })

const shown = ref(false)
const type = computed(() => (props.type === 'password' && shown.value ? 'text' : (props.type ?? 'text')))
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <div class="line">
      <input
        :id="id"
        ref="input"
        v-model="value"
        :type="type"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :autocapitalize="autocomplete === 'name' ? 'words' : 'none'"
        :spellcheck="false"
        :aria-invalid="Boolean(problem)"
        :aria-describedby="`${id}-note`"
      />
      <button v-if="props.type === 'password'" type="button" :aria-pressed="shown" @click="shown = !shown">
        {{ shown ? 'Ocultar' : 'Ver' }}<span class="aside"> contraseña</span>
      </button>
    </div>
    <p :id="`${id}-note`" :class="{ problem }" v-text="problem || help" />
  </div>
</template>

<style scoped>
.field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

label {
  font-weight: 600;
}

/* A ruled line of the sheet, to write on. */
.line {
  position: relative;
  display: flex;
  border-bottom: 1.5px solid currentcolor;
}

/* It draws itself from the left, like a stroke of the pen. */
.line::after {
  position: absolute;
  inset: auto 0 -2.5px;
  height: 3.5px;
  content: '';
  background: #b5543f;
  border-radius: 2px;
  transform: scaleX(0);
  transform-origin: left;
}

.line:has(input:focus)::after,
.line:has(input[aria-invalid='true'])::after {
  transform: none;
}

@media (prefers-reduced-motion: no-preference) {
  .line::after {
    transition: transform 320ms cubic-bezier(0.3, 0.7, 0.2, 1);
  }
}

input {
  flex: 1;
  min-width: 0;
  height: 2.75rem;
  padding: 0 0.125rem;
  color: inherit;
  font: 1.125rem system-ui, sans-serif;
  background: none;
  border: 0;
  border-radius: 0;
  /* The line shows it. */
  outline: none;
}

/* The browser paints its own background when it fills a field. This keeps the paper. */
input:autofill {
  -webkit-text-fill-color: #4a2c2a;
  box-shadow: inset 0 0 0 3rem #f6ead2;
}

button {
  padding: 0 0.25rem 0 0.75rem;
  color: inherit;
  font: 600 0.9375rem system-ui, sans-serif;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  background: none;
  border: 0;
  cursor: pointer;
}

.aside {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

p {
  margin: 0.375rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.4;
  text-wrap: pretty;
}

p:empty {
  display: none;
}

.problem {
  color: #9a3b28;
  font-weight: 600;
}
</style>
