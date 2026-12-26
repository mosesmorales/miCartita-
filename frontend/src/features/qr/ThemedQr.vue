<script setup lang="ts">
import { computed, watch } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import type { FinishedQr } from './make-qr'
import { useQr } from './use-qr'

const { kit, url, phrase = '' } = defineProps<{
  kit: ThemeKit
  /** Full address, from letterUrl() or publicUrl(). */
  url: string
  /** Turns the QR into the card to print. */
  phrase?: string
}>()

const emit = defineEmits<{
  /** The QR on screen, once it could be read. Null while there is none that is up to date. */
  change: [qr: FinishedQr | null]
}>()

const state = useQr(() => ({ kit, url, phrase }))
watch(state, ({ qr, drawing }) => emit('change', drawing ? null : qr))

const ratio = computed(() => {
  const view = state.value.qr?.layout.view
  return view ? `${view.width} / ${view.height}` : '1'
})
</script>

<template>
  <div class="themed-qr" :aria-busy="state.drawing">
    <p v-if="state.error" class="notice" role="alert">
      {{ state.error }}
    </p>
    <img
      v-else-if="state.qr"
      :src="state.imageUrl"
      :alt="`QR con el tema ${kit.theme.name}`"
      :style="{ aspectRatio: ratio }"
    />
    <p v-else class="notice" role="status">
      Dibujando el QR…
    </p>
  </div>
</template>

<style scoped>
img {
  display: block;
  width: 100%;
  height: auto;
}

.notice {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  margin: 0;
  padding: 1.5rem;
  text-align: center;
}
</style>
