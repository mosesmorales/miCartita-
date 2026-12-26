<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useAccount } from '@/features/account'
import type { ThemeKit } from '@/shared/themes'
import { useArrival } from './motion'

const props = defineProps<{ kit: ThemeKit }>()

const store = useAccount()
const note = useTemplateRef('note')
const arrived = useArrival(note, '-18% 0px')

const { theme, textureUrl, tapeUrl, stickerUrls } = props.kit
const paper = { background: `url("${textureUrl}") 50% 0 / 28rem, ${theme.paper.color}` }
</script>

<template>
  <section class="closing" aria-label="Posdata">
    <div ref="note" class="note" :class="{ arrived }" :style="paper">
      <span class="tape" :style="{ backgroundImage: `url(&quot;${tapeUrl}&quot;)` }" />
      <p class="ps">
        P. D. Es gratis y solo pide tu nombre y un correo. Las fotos que pongas se ven desde tu
        carta y desde ningún otro lado.
      </p>
      <p class="ps">
        ¿A quién le debes una carta?
      </p>
      <div class="actions">
        <RouterLink v-if="store.account" class="primary" :to="{ name: 'letter-new' }">
          Escribir una carta
        </RouterLink>
        <RouterLink v-else class="primary" :to="{ name: 'sign-up' }">Crear mi cuenta</RouterLink>
        <RouterLink class="secondary" :to="{ name: 'demo-editor' }">Probar sin cuenta</RouterLink>
      </div>
      <img class="seal" :src="stickerUrls['sello-cera']" alt="" />
    </div>
  </section>
</template>

<style scoped src="./buttons.css" />
<style scoped>
.closing {
  padding: clamp(5rem, 18vw, 9rem) 1.25rem clamp(5rem, 16vw, 8rem);
  overflow-x: clip;
}

.note {
  position: relative;
  max-width: 38rem;
  margin: 0 auto;
  padding: 3rem 1.75rem 2.25rem;
  box-shadow: 0 1px 3px 1px rgb(0 0 0 / 10%), 0 10px 32px 2px rgb(60 40 20 / 18%);
  rotate: -1.2deg;
}

.tape {
  position: absolute;
  top: -1rem;
  left: calc(50% - 5rem);
  width: 10rem;
  height: 2.125rem;
  background-size: auto 100%;
  rotate: 2deg;
}

.ps {
  margin: 0 0 1.25rem;
  font: 500 clamp(1.875rem, 7.5vw, 2.5rem) / 1.12 Caveat, cursive;
  text-wrap: pretty;
}

.actions {
  display: grid;
  gap: 0.25rem;
}

.seal {
  position: absolute;
  right: -0.5rem;
  bottom: -2.5rem;
  width: 6.5rem;
  rotate: 9deg;
}

@media (min-width: 40rem) {
  .note {
    padding: 4rem 4rem 3rem;
  }

  .actions {
    display: flex;
    gap: 1rem;
  }

  .seal {
    right: -2rem;
    width: 8.5rem;
  }
}

/* The note falls on the desk, and then it is sealed. */
@media (prefers-reduced-motion: no-preference) {
  .note {
    transition: transform 800ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 300ms;
  }

  .note:not(.arrived) {
    opacity: 0;
    transform: translateY(5rem) rotate(5deg);
  }

  .seal {
    transition: scale 260ms 700ms cubic-bezier(0.5, 0, 0.8, 0.5), opacity 120ms 700ms;
  }

  .note:not(.arrived) .seal {
    opacity: 0;
    scale: 1.8;
  }
}
</style>
