<script setup lang="ts">
import { onMounted, useId, useTemplateRef } from 'vue'

defineProps<{ title: string }>()
/** It also fires with the Escape key and with the back gesture of Android. */
const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()

onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" class="dialog" :aria-labelledby="titleId" @cancel.prevent="emit('close')">
    <h2 :id="titleId">
      {{ title }}
    </h2>
    <slot />
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(100% - 2rem, 26rem);
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  padding: 1.5rem;
  border: 0;
  border-radius: 1rem;
  background: #fbf6ec;
  color: #4a2c2a;
  box-shadow: 0 20px 60px rgb(40 20 10 / 35%);
}

.dialog::backdrop {
  background: rgb(50 30 20 / 45%);
}

h2 {
  margin: 0 0 0.5rem;
  font: 500 2.125rem / 1.1 Caveat, cursive;
  text-wrap: balance;
}

.dialog :deep(p) {
  margin: 0 0 1rem;
  text-wrap: pretty;
}

.dialog :deep(.actions) {
  display: flex;
  flex-wrap: wrap-reverse;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.25rem;
}
</style>
