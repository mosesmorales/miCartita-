<script setup lang="ts">
import { onMounted } from 'vue'
import { useAccount } from '@/features/account'
import { getTheme } from '@/shared/themes'
import ClosingNote from './ClosingNote.vue'
import HeroLetter from './HeroLetter.vue'
import HowItWorks from './HowItWorks.vue'
import OpenIt from './OpenIt.vue'
import SiteHeader from './SiteHeader.vue'

/** The paper with the colors of the site. */
const kit = getTheme('flores-prensadas', 1)

const store = useAccount()
onMounted(() => store.loadIfKnown())
</script>

<template>
  <div class="landing">
    <SiteHeader />
    <main>
      <HeroLetter :kit="kit" />
      <HowItWorks :kit="kit" />
      <OpenIt />
      <ClosingNote :kit="kit" />
    </main>
    <footer>
      <RouterLink :to="{ name: 'privacy' }">Aviso de privacidad</RouterLink>
    </footer>
  </div>
</template>

<style scoped>
.landing {
  background: radial-gradient(110% 48rem at 30% 5rem, #f4eee4, transparent) no-repeat;
}

/* Whatever sticks out of the envelope must not make the page wider. Clip, unlike hidden, lets the
   letter of the steps stay in place. */
main {
  overflow-x: clip;
}

footer {
  display: grid;
  justify-items: center;
  padding: 0 1.25rem 1.5rem;
}

footer a {
  padding: 0.75rem;
}
</style>
