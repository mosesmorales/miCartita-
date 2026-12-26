<script setup lang="ts">
import EditorIcon, { type IconName } from './EditorIcon.vue'

withDefaults(
  defineProps<{
    icon: IconName
    label: string
    /** Only the icon. The name stays for screen readers. */
    compact?: boolean
    /** Only for buttons that open and close something. */
    pressed?: boolean
  }>(),
  { pressed: undefined },
)
</script>

<template>
  <button
    type="button"
    class="button"
    :class="{ compact }"
    :aria-label="compact ? label : undefined"
    :title="compact ? label : undefined"
    :aria-pressed="pressed"
  >
    <EditorIcon :name="icon" />
    <span v-if="!compact">{{ label }}</span>
  </button>
</template>

<style scoped>
.button {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.1875rem;
  min-width: 2.75rem;
  min-height: 3.25rem;
  padding: 0.25rem 0.375rem;
  border: 0;
  border-radius: 0.625rem;
  background: none;
  color: inherit;
  font: 500 0.75rem / 1.1 system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.compact {
  min-height: 2.75rem;
}

/* On a phone the hover stays after a tap, so only a mouse gets it. */
@media (hover: hover) {
  .button:hover:not(:disabled, [aria-pressed='true']) {
    background: rgb(74 44 42 / 7%);
  }
}

.button[aria-pressed='true'] {
  background: #4a2c2a;
  color: #fbf3e4;
}

.button:disabled {
  opacity: 0.35;
  cursor: default;
}
</style>
