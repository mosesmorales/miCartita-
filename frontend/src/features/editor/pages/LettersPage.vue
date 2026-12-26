<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'

import { getTheme } from '@/shared/themes'

import { openProblem } from '../model/save-message'
import { listLetters } from '../storage/api-storage'
import { toStorageError, type StorageError } from '../storage/errors'
import type { LetterSummary } from '../storage/types'

const letters = shallowRef<LetterSummary[] | null>(null)
const problem = shallowRef<StorageError | null>(null)

const signInUrl = `/admin/login/?next=${encodeURIComponent('/mis-cartas')}`
const dates = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' })

async function load() {
  problem.value = null
  try {
    letters.value = await listLetters()
  } catch (error) {
    problem.value = toStorageError(error)
  }
}
onMounted(load)

function pageOf({ id, status }: LetterSummary) {
  return { name: status === 'published' ? 'letter-qr' : 'letter-edit', params: { id } }
}

function paperOf({ theme: { id, version } }: LetterSummary) {
  const { theme, textureUrl } = getTheme(id, version)
  return {
    color: theme.ink,
    background: `${theme.paper.color} url("${textureUrl}")`,
    fontFamily: `"${theme.font}", cursive`,
  }
}
</script>

<template>
  <main v-if="problem" class="message">
    <h1>{{ problem.kind === 'signed-out' ? 'Entra para ver tus cartas' : openProblem(problem.kind).title }}</h1>
    <p>{{ openProblem(problem.kind).help }}</p>
    <a v-if="problem.kind === 'signed-out'" class="primary" :href="signInUrl">Entrar</a>
    <button v-else type="button" class="primary" @click="load">
      Intentar de nuevo
    </button>
  </main>

  <main v-else class="letters">
    <header>
      <h1>Mis cartas</h1>
      <RouterLink class="primary" :to="{ name: 'letter-new' }">Nueva carta</RouterLink>
    </header>

    <p v-if="letters === null" role="status">
      Buscando tus cartas…
    </p>
    <p v-else-if="letters.length === 0">
      Todavía no hay ninguna. La primera empieza con una hoja en blanco.
    </p>
    <ul v-else>
      <li v-for="letter in letters" :key="letter.id">
        <RouterLink :to="pageOf(letter)" :style="paperOf(letter)">
          <span class="excerpt">{{ letter.excerpt || 'Sin texto' }}</span>
          <span class="details">
            {{ letter.status === 'published' ? 'Publicada · ver su QR' : 'Borrador' }} ·
            {{ dates.format(new Date(letter.updatedAt)) }}
          </span>
        </RouterLink>
      </li>
    </ul>
  </main>
</template>

<style scoped src="../components/actions.css" />
<style scoped>
.letters {
  max-width: 60rem;
  margin: 0 auto;
  padding: clamp(1.5rem, 6vw, 4rem) 1.25rem 4rem;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}

.letters h1 {
  margin: 0;
  font: 500 clamp(3rem, 12vw, 4rem) / 1 Caveat, cursive;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li a {
  display: grid;
  align-content: space-between;
  gap: 1.5rem;
  min-height: 10rem;
  padding: 1.25rem;
  box-shadow: 0 1px 2px rgb(60 40 20 / 20%), 0 8px 20px rgb(60 40 20 / 12%);
  text-decoration: none;
}

.excerpt {
  display: -webkit-box;
  overflow: hidden;
  font-size: 1.5rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.details {
  font: 0.875rem / 1.3 system-ui, sans-serif;
}
</style>
