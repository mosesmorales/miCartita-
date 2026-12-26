<script setup lang="ts">
import { createMemoryStorage, LetterEditor } from '@/features/editor'
import { publicUrl } from '@/features/qr'
import { starterLetter } from './sampleLetter'

// Nothing leaves this page, so a letter made here has no address. Its QR opens the demo:
// whoever scans it finds the sample letter instead of an error.
const storage = createMemoryStorage({ publicUrl: () => publicUrl('/demo') })
</script>

<template>
  <LetterEditor class="editor" :storage="storage" :initial-letter="starterLetter">
    <template #notice>
      <p class="notice">
        <strong>Estás en la demo.</strong> Nada se guarda: al cerrar o recargar, tu carta se borra.
        <RouterLink :to="{ name: 'demo' }">Salir</RouterLink>
      </p>
    </template>
  </LetterEditor>
</template>

<style scoped>
.editor {
  height: 100dvh;
}

.notice {
  margin: 0;
  padding: 0.5rem 1.0625rem;
  color: #4a2c2a;
  background: #f6e3b4;
  font-size: 0.9375rem;
  line-height: 1.4;
  text-align: center;
}

.notice a {
  font-weight: 600;
}
</style>
