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
      <slot name="actions" />
      <button type="button" class="done" @click="emit('close')">
        Listo
      </button>
      <div v-if="$slots.filters" class="filters">
        <slot name="filters" />
      </div>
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
  padding: 0 1rem 1rem;
  outline: none;
}

@container (width >= 56rem) {
  .panel {
    max-height: none;
  }
}

/* It stays in sight, so that a long list can be closed from anywhere. */
header {
  position: sticky;
  top: 0;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 0 0.75rem;
  align-items: center;
  margin: 0 -1rem;
  padding: 0.5rem 1rem 0;
  background: #fbf6ec;
}

.filters {
  grid-column: 1 / -1;
  min-width: 0;
}

h2 {
  margin: 0;
  font: 600 1rem / 1.3 system-ui, sans-serif;
}

.done {
  grid-column: 3;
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
