<script setup lang="ts">
import { computed, ref } from 'vue'

import { ThemedQr } from '@/features/qr'
import type { ThemeKit } from '@/shared/themes'

const props = defineProps<{ url: string; theme: ThemeKit }>()
const emit = defineEmits<{ edit: [] }>()

const canShare = 'share' in navigator
const copied = ref<'yes' | 'no' | null>(null)
const readableUrl = computed(() => props.url.replace(/^https?:\/\//, ''))

async function copy() {
  try {
    await navigator.clipboard.writeText(props.url)
    copied.value = 'yes'
  } catch {
    copied.value = 'no'
  }
}

async function share() {
  // Closing the menu of the phone without choosing anything is not a failure.
  await navigator.share({ url: props.url }).catch(() => undefined)
}
</script>

<template>
  <section class="published">
    <h1>Tu carta está lista</h1>
    <p>Quien escanee este QR verá el sobre y podrá abrirla.</p>

    <div class="qr">
      <ThemedQr :kit="theme" :url="url" />
    </div>

    <a class="link" :href="url" target="_blank" rel="noopener">{{ readableUrl }}</a>

    <div class="actions">
      <slot />
      <button v-if="canShare" type="button" class="secondary" @click="share">
        Compartir enlace
      </button>
      <button v-else type="button" class="secondary" @click="copy">
        {{ copied === 'yes' ? 'Enlace copiado' : 'Copiar enlace' }}
      </button>
      <button type="button" class="secondary" @click="emit('edit')">
        Volver a editarla
      </button>
    </div>
    <p v-if="copied === 'no'" role="alert">
      No pudimos copiarlo. Mantén presionado el enlace para copiarlo a mano.
    </p>
  </section>
</template>

<style scoped src="./actions.css" />
<style scoped>
.published {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 1rem;
  min-height: 100%;
  padding: 2rem 1.25rem 3rem;
  text-align: center;
}

h1 {
  margin: 0;
  font: 500 clamp(2.75rem, 12vw, 3.5rem) / 1 Caveat, cursive;
}

p {
  max-width: 30ch;
  margin: 0;
}

.qr {
  width: min(100%, 19rem);
}

.link {
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
</style>
