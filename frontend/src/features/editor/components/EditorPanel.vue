<script setup lang="ts">
import { onMounted, useId, useTemplateRef } from 'vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const panel = useTemplateRef<HTMLElement>('panel')

// The next Tab goes to what the panel offers.
onMounted(() => panel.value?.focus({ preventScroll: true }))
</script>

<template>
  <section
    ref="panel"
    class="panel"
    tabindex="-1"
    :aria-labelledby="titleId"
    @keydown.esc.stop="emit('close')"
  >
    <header>
      <h2 :id="titleId">
        {{ title }}
      </h2>
      <button type="button" @click="emit('close')">
        Listo
      </button>
    </header>
    <slot />
  </section>
</template>

<style scoped>
.panel {
  display: grid;
  gap: 0.75rem;
  max-height: 19rem;
  overflow-y: auto;
  padding: 0.5rem 1rem 1rem;
  outline: none;
}

@container (width >= 56rem) {
  .panel {
    max-height: none;
  }
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h2 {
  margin: 0;
  font: 600 1rem / 1.3 system-ui, sans-serif;
}

button {
  min-height: 2.75rem;
  margin-right: -0.5rem;
  padding: 0 0.5rem;
  border: 0;
  background: none;
  color: #8f3b29;
  font: 600 1rem system-ui, sans-serif;
  cursor: pointer;
}
</style>
