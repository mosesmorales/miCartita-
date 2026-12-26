<script lang="ts">
/** The envelope opens once. Whoever comes back from another page finds the letter already out. */
let opened = false
</script>

<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import { useAccount } from '@/features/account'
import { publicUrl, ThemedQr } from '@/features/qr'
import { LetterInEnvelope } from '@/shared/envelope'
import type { ThemeKit } from '@/shared/themes'
import { prefersCalm } from './motion'

defineProps<{ kit: ThemeKit }>()

const store = useAccount()

const still = opened || prefersCalm()
const state = ref<'sealed' | 'out'>(still ? 'out' : 'sealed')
/** Only where it fits: nobody can scan the phone they are holding. */
const showsQr = shallowRef(false)

onMounted(() => {
  showsQr.value = window.matchMedia?.('(min-width: 60rem)').matches ?? false
  if (state.value === 'out') return
  opened = true
  // Long enough to see that it was closed.
  setTimeout(() => (state.value = 'out'), 550)
})
</script>

<template>
  <LetterInEnvelope class="hero" :class="{ still }" :theme="kit" :state="state">
    <img class="sticker leaf" :src="kit.stickerUrls.hoja" alt="" />
    <span class="tape" :style="{ backgroundImage: `url(&quot;${kit.tapeUrl}&quot;)` }" />

    <div class="content">
      <div class="words">
        <h1>Regala una carta que se abre con un QR</h1>
        <p>
          La escribes y la decoras en tu celular. Quien escanea el QR recibe un sobre, rompe el
          sello y&nbsp;lee&nbsp;tu&nbsp;carta.
        </p>
        <div class="actions">
          <RouterLink v-if="store.account" class="primary" :to="{ name: 'letter-new' }">
            Escribir una carta
          </RouterLink>
          <RouterLink v-else class="primary" :to="{ name: 'sign-up' }">Crear mi cuenta</RouterLink>
          <RouterLink class="secondary" :to="{ name: 'demo-editor' }">Probar sin cuenta</RouterLink>
        </div>
      </div>

      <figure v-if="showsQr" class="qr">
        <ThemedQr :kit="kit" :url="publicUrl('/demo')" />
        <figcaption>Escanéalo: abre una carta de ejemplo</figcaption>
      </figure>
    </div>

    <template #nook>
      <img class="sticker daisy" :src="kit.stickerUrls.margarita" alt="" />
    </template>
  </LetterInEnvelope>
</template>

<style scoped src="./buttons.css" />
<style scoped>
.hero {
  --envelope-max: 60rem;

  width: min(100% - 1.5rem, 60rem);
  margin: 1rem auto 0;
}

.content {
  display: grid;
  gap: 2rem;
  padding: 3.25rem 1.5rem 0.5rem;
}

h1 {
  margin: 0;
  font: 500 clamp(3.25rem, 14.5vw, 4rem) / 0.92 Caveat, cursive;
}

.words p {
  max-width: 32rem;
  margin: 1.125rem 0 1.5rem;
  font-size: 1.125rem;
  text-wrap: pretty;
}

.actions {
  display: grid;
  gap: 0.25rem;
}

.tape {
  position: absolute;
  top: -0.875rem;
  left: calc(50% - 5rem);
  width: 9rem;
  height: 2rem;
  background-size: auto 100%;
  rotate: -3deg;
}

.sticker {
  position: absolute;
  filter: drop-shadow(0 2px 2px rgb(60 40 20 / 24%));
}

.daisy {
  top: 3%;
  left: 50%;
  width: min(27%, 11rem);
  translate: -50%;
  rotate: -8deg;
}

.leaf {
  top: -1.25rem;
  right: -0.75rem;
  width: 4.75rem;
  rotate: 12deg;
}

.qr {
  margin: 0;
  text-align: center;
  rotate: 2.5deg;
}

.qr figcaption {
  margin-top: 0.75rem;
  font-size: 0.9375rem;
}

@media (min-width: 40rem) {
  .actions {
    display: flex;
    gap: 1rem;
  }
}

@media (min-width: 60rem) {
  .content {
    grid-template-columns: minmax(0, 1fr) 15.5rem;
    gap: 3.5rem;
    align-items: center;
    padding: 3.5rem 4rem 0;
  }

  h1 {
    font-size: 5.25rem;
  }

  .words p {
    font-size: 1.25rem;
  }

  .leaf {
    top: auto;
    right: auto;
    bottom: 34%;
    left: -2.5rem;
    width: 7rem;
    rotate: -24deg;
  }
}

/* Once the sheet is out, the stickers are pressed on it one by one. */
@media (prefers-reduced-motion: no-preference) {
  .hero:not(.still) .sticker {
    animation: press 420ms cubic-bezier(0.3, 1.5, 0.5, 1) both;
  }

  .hero:not(.still) .leaf {
    animation-delay: 1750ms;
  }

  .hero:not(.still) .daisy {
    animation-delay: 1950ms;
  }
}

@keyframes press {
  from {
    opacity: 0;
    scale: 1.7;
  }
}
</style>
