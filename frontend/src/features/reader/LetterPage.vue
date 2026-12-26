<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { paletteOf } from '@/shared/envelope'
import { getLatestThemes, type ThemeKit } from '@/shared/themes'
import LetterReveal from './LetterReveal.vue'
import { readLetter, type OpenLetter, type Reading } from './letters'
import LockedLetter from './LockedLetter.vue'
import NoteScreen from './NoteScreen.vue'
import { usePageColor } from './page-color'

const props = defineProps<{ slug: string }>()

/** A slow font must not keep anyone from their letter. */
const FONT_PATIENCE_MS = 2000

const reading = ref<Reading>()
const justUnlocked = ref(false)

// Without a letter there is no theme to follow. This one has the colors of the home page.
const themes = getLatestThemes()
const houseTheme = themes.find(({ theme }) => theme.id === 'flores-prensadas') ?? themes[0]!

usePageColor(() => reading.value && paletteOf(themeOf(reading.value).theme).desk)

const title = document.title
const hasLetter = computed(() => reading.value?.state === 'open' || reading.value?.state === 'locked')
watch(hasLetter, (found) => (document.title = found ? 'Una carta para ti' : title))

watch(() => props.slug, load, { immediate: true })
onMounted(() => window.addEventListener('online', retryOffline))
onBeforeUnmount(() => {
  window.removeEventListener('online', retryOffline)
  document.title = title
})

async function load() {
  const { slug } = props
  reading.value = undefined
  justUnlocked.value = false
  const result = await readLetter(slug)
  await lettering(themeOf(result))
  if (slug === props.slug) reading.value = result
}

function retryOffline() {
  if (reading.value?.state === 'offline') load()
}

function show(letter: OpenLetter) {
  justUnlocked.value = true
  reading.value = letter
}

function themeOf(result: Reading): ThemeKit {
  return 'theme' in result ? result.theme : houseTheme
}

/** Waits for the lettering of the theme, so that the words do not change shape while being read. */
async function lettering({ theme }: ThemeKit) {
  const patience = new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE_MS))
  await Promise.race([document.fonts?.load(`1em "${theme.font}"`), patience]).catch(() => {})
}
</script>

<template>
  <p v-if="!reading" class="searching" role="status">
    Buscando tu carta…
  </p>

  <main v-else class="page">
    <LetterReveal
      v-if="reading.state === 'open'"
      :letter="reading.letter"
      :theme="reading.theme"
      :photo-url="reading.photoUrl"
      :open-now="justUnlocked"
    />

    <LockedLetter
      v-else-if="reading.state === 'locked'"
      :slug="slug"
      :theme="reading.theme"
      :hint="reading.hint"
      @unlocked="show"
    />

    <NoteScreen
      v-else-if="reading.state === 'missing'"
      :theme="houseTheme"
      empty
      title="No encontramos esta carta"
    >
      <p>Revisa que el enlace esté completo o vuelve a escanear el QR.</p>
    </NoteScreen>

    <NoteScreen
      v-else-if="reading.state === 'offline'"
      :theme="houseTheme"
      title="No hay conexión"
    >
      <p>Tu carta te espera aquí. En cuanto vuelva el internet la buscamos otra vez.</p>
      <button class="note-button" type="button" @click="load">
        Intentar otra vez
      </button>
    </NoteScreen>

    <NoteScreen v-else :theme="houseTheme" title="No pudimos traer tu carta">
      <p>Es un problema nuestro, no de tu enlace. Intenta otra vez en un momento.</p>
      <button class="note-button" type="button" @click="load">
        Intentar otra vez
      </button>
    </NoteScreen>
  </main>
</template>

<style scoped>
.page {
  animation: arrive 500ms;
}

.searching {
  display: grid;
  place-items: center;
  min-height: 100svh;
  margin: 0;
  font: 1.625rem Caveat, cursive;
  /* Usually the letter comes before anyone has to read this. */
  animation: arrive 500ms 700ms both;
}

@keyframes arrive {
  from {
    opacity: 0;
  }
}
</style>
