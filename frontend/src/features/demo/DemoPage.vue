<script setup lang="ts">
import { publicUrl, ThemedQr } from '@/features/qr'
import { LetterReveal } from '@/features/reader'
import { getTheme } from '@/shared/themes'
import { sampleLetter, samplePhotoUrl } from './sampleLetter'

const kit = getTheme(sampleLetter.theme.id, sampleLetter.theme.version)
</script>

<template>
  <main class="demo">
    <header class="intro">
      <h1>Una carta que se abre con un QR</h1>
      <p>La escribes y la decoras en tu celular. Quien escanea el QR recibe esto.</p>
    </header>

    <figure class="qr">
      <ThemedQr :kit="kit" :url="publicUrl('/demo')" />
      <figcaption>Escanéalo con tu celular</figcaption>
    </figure>

    <section class="letter" aria-label="Carta de ejemplo">
      <LetterReveal
        :letter="sampleLetter"
        :theme="kit"
        :photo-url="samplePhotoUrl"
        stage-height="clamp(16rem, 100svh - 21rem, 34rem)"
      />
    </section>

    <div class="try">
      <RouterLink class="button" :to="{ name: 'demo-editor' }">Pruébala</RouterLink>
      <p>Sin registro. Nada se guarda.</p>
    </div>
  </main>
</template>

<style scoped>
.demo {
  display: grid;
  grid-template-columns: 1fr 6.5rem;
  grid-template-areas:
    'intro qr'
    'letter letter'
    'try try';
  gap: 1.25rem 1rem;
  align-items: center;
  max-width: 28rem;
  margin: 0 auto;
  padding: 1.5rem 1.0625rem 0;
}

.intro {
  grid-area: intro;
}

h1 {
  margin: 0;
  font: 500 2.375rem / 0.95 Caveat, cursive;
}

.intro p {
  margin: 0.625rem 0 0;
  line-height: 1.4;
}

.qr {
  grid-area: qr;
  margin: 0;
}

/* On a phone the QR is there to be seen: nobody can scan their own screen. */
.qr figcaption {
  display: none;
}

.letter {
  grid-area: letter;
  overflow: clip;
  border-radius: 0.75rem;
}

/* An open letter is taller than the screen, so the button stays in sight. */
.try {
  position: sticky;
  bottom: 0;
  grid-area: try;
  margin-inline: -1.0625rem;
  padding: 0.75rem 1.0625rem calc(0.75rem + env(safe-area-inset-bottom));
  background: #e9dfd0;
  text-align: center;
}

.try p {
  margin: 0.375rem 0 0;
  font-size: 0.9375rem;
}

.button {
  display: block;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  color: #fbf3e4;
  background: #4a2c2a;
  font-size: 1.125rem;
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  background: #613b38;
}

@media (min-width: 56rem) {
  .demo {
    grid-template-columns: 20rem 24rem;
    grid-template-rows: auto auto 1fr;
    grid-template-areas:
      'intro letter'
      'qr letter'
      'try letter';
    gap: 1.75rem 6rem;
    align-items: start;
    justify-content: center;
    max-width: none;
    padding-block: clamp(2.5rem, 10vh, 6rem) 4rem;
  }

  h1 {
    font-size: 3.75rem;
  }

  .intro p {
    margin-top: 1rem;
    font-size: 1.1875rem;
  }

  .qr {
    display: flex;
    align-items: center;
    gap: 1.25rem;
  }

  .qr > :first-child {
    flex: none;
    width: 9.5rem;
  }

  .qr figcaption {
    display: block;
  }

  .try {
    position: static;
    margin: 0;
    padding: 0;
    text-align: left;
  }

  .button {
    display: inline-block;
    padding-inline: 2.5rem;
  }
}
</style>
