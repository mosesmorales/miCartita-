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
    <template #back>
      <RouterLink :to="{ name: 'demo' }">Salir</RouterLink>
    </template>
    <template #notice>
      <p class="notice">
        <strong>Estás en la demo.</strong> Nada se guarda: al cerrar o recargar, tu carta se borra.
      </p>
    </template>
    <template #published>
      <div class="row">
        <p class="sample">
          <strong>Este QR es de muestra.</strong> Tu carta no se guardó, así que abre la carta de
          ejemplo.
        </p>
      </div>
      <RouterLink class="leave" :to="{ name: 'demo' }">Volver a la demo</RouterLink>
    </template>
  </LetterEditor>
</template>

<style scoped>
.editor {
  height: 100dvh;
}

.notice,
.sample {
  margin: 0;
  color: #4a2c2a;
  background: #f6e3b4;
  font-size: 0.9375rem;
  line-height: 1.4;
  text-align: center;
}

.notice {
  padding: 0.5rem 1.0625rem;
}

/* The actions are a flexible row, and the text takes one for itself. */
.row {
  flex-basis: 100%;
}

.sample {
  max-width: 24rem;
  margin-inline: auto;
  padding: 0.625rem 1rem;
  border-radius: 0.5rem;
}

.leave {
  padding: 0.625rem 1.25rem;
  border-radius: 0.5rem;
  color: #fbf3e4;
  background: #4a2c2a;
  font-weight: 600;
  text-decoration: none;
}
</style>
