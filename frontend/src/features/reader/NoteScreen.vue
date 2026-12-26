<script setup lang="ts">
import type { ThemeKit } from '@/shared/themes'
import EnvelopeStage from './EnvelopeStage.vue'

/** What the page says when there is no letter to open yet: an envelope, and a note under it. */
defineProps<{
  theme: ThemeKit
  /** An open envelope with nothing inside, instead of a closed one. */
  empty?: boolean
  title: string
}>()
</script>

<template>
  <EnvelopeStage :theme="theme" :state="empty ? 'empty' : 'sealed'">
    <section class="note">
      <h1>{{ title }}</h1>
      <slot />
    </section>
  </EnvelopeStage>
</template>

<style scoped>
.note {
  position: relative;
  display: grid;
  gap: 0.375rem;
  justify-items: center;
  width: min(100% - 2.5rem, 24rem);
  margin: calc(var(--envelope-top) + var(--envelope-h) + 1.375rem) auto 1.25rem;
  font-size: 1.375rem;
  line-height: 1.25;
  text-align: center;
  overflow-wrap: anywhere;
}

h1 {
  margin: 0;
  font-size: 1.875rem;
  font-weight: inherit;
  line-height: 1.15;
}

/* What comes in the slot belongs to other components, so these reach further than usual. */
.note :deep(p) {
  margin: 0;
}

.note :deep(.note-button) {
  min-height: 3rem;
  padding: 0 1.25rem;
  color: var(--desk);
  font: inherit;
  background: var(--ink);
  border: 0;
  border-radius: 0.5rem;
  cursor: pointer;
}

.note :deep(p + .note-button) {
  margin-top: 0.625rem;
}

.note :deep(.note-button:disabled) {
  opacity: 0.6;
  cursor: progress;
}

.note :deep(:focus-visible) {
  outline-color: var(--ink);
}
</style>
