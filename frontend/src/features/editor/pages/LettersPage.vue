<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

import { signInPath, useAccount } from '@/features/account'
import { getTheme } from '@/shared/themes'

import ReopenDialog from '../components/ReopenDialog.vue'
import { openProblem } from '../model/save-message'
import { listLetters, reopenLetter } from '../storage/api-storage'
import { toStorageError, type StorageError } from '../storage/errors'
import type { LetterSummary } from '../storage/types'

const letters = shallowRef<LetterSummary[] | null>(null)
const problem = shallowRef<StorageError | null>(null)

const router = useRouter()
const store = useAccount()
const leaving = ref(false)
const title = computed(() => (store.account?.name ? `Las cartas de ${store.account.name}` : 'Mis cartas'))
const dates = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' })

async function load() {
  problem.value = null
  try {
    letters.value = await listLetters()
  } catch (error) {
    const { kind } = (problem.value = toStorageError(error))
    if (kind === 'signed-out') await router.replace(signInPath())
  }
}
onMounted(() => {
  void load()
  if (!store.account) void store.load()
})

async function leave() {
  leaving.value = true
  if (await store.signOut()) await router.push({ name: 'home' })
  leaving.value = false
}

/** The published letter that someone wants to change, while they confirm it. */
const reopening = ref<string | null>(null)

async function reopen(id: string) {
  await reopenLetter(id)
  await router.push({ name: 'letter-edit', params: { id } })
}

function stateOf({ status, slug }: LetterSummary) {
  if (status === 'published') return 'Publicada · ver su QR'
  return slug ? 'Borrador · su QR está en pausa' : 'Borrador'
}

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
  <main v-if="problem && problem.kind !== 'signed-out'" class="message">
    <h1>{{ openProblem(problem.kind).title }}</h1>
    <p>{{ openProblem(problem.kind).help }}</p>
    <button type="button" class="primary" @click="load">
      Intentar de nuevo
    </button>
  </main>

  <main v-else class="letters">
    <header>
      <h1>{{ title }}</h1>
      <div class="actions">
        <button type="button" class="leave" :disabled="leaving" @click="leave">
          Salir
        </button>
        <RouterLink class="primary" :to="{ name: 'letter-new' }">Nueva carta</RouterLink>
      </div>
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
            {{ stateOf(letter) }} ·
            {{ dates.format(new Date(letter.updatedAt)) }}
          </span>
        </RouterLink>
        <button
          v-if="letter.status === 'published'"
          type="button"
          class="edit"
          :aria-label="`Volver a editar: ${letter.excerpt || 'Sin texto'}`"
          @click="reopening = letter.id"
        >
          Volver a editar
        </button>
      </li>
    </ul>
    <ReopenDialog
      v-if="reopening"
      :reopen="() => reopen(reopening!)"
      @close="reopening = null"
    />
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

.actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.leave,
.edit {
  min-height: 3rem;
  padding: 0 1rem;
  color: inherit;
  font: 600 1rem system-ui, sans-serif;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  background: none;
  border: 0;
  cursor: pointer;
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

.edit {
  min-height: 2.75rem;
  padding: 0 1.25rem;
  font-size: 0.9375rem;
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
