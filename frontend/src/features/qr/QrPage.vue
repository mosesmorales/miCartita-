<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { signInPath } from '@/features/account'
import { api } from '@/shared/api'
import { getTheme, type ThemeKit } from '@/shared/themes'
import { letterUrl } from './links'
import type { FinishedQr } from './make-qr'
import { MAX_PHRASE_LENGTH } from './phrase'
import ThemedQr from './ThemedQr.vue'

const { id } = defineProps<{ id: string }>()

type Page =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'draft' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; kit: ThemeKit; url: string; excerpt: string }

const page = shallowRef<Page>({ status: 'loading' })
const loginUrl = computed(() => signInPath(`/mis-cartas/${id}/qr`))

async function load() {
  page.value = { status: 'loading' }
  try {
    const { data: letter, error } = await api.GET('/api/letters/{letter_id}', {
      params: { path: { letter_id: id } },
    })
    if (error?.code === 'not_signed_in') page.value = { status: 'signed-out' }
    else if (!letter) page.value = { status: 'failed', message: error?.detail ?? unreachable }
    else if (!letter.slug) page.value = { status: 'draft' }
    else {
      page.value = {
        status: 'ready',
        kit: getTheme(letter.theme.id, letter.theme.version),
        url: letterUrl(letter.slug),
        excerpt: letter.excerpt,
      }
    }
  } catch {
    page.value = { status: 'failed', message: unreachable }
  }
}
const unreachable = 'Revisa tu conexión e inténtalo de nuevo.'
watch(() => id, load, { immediate: true })

const shape = ref<'card' | 'qr'>('card')
const phrase = ref('Ábreme con tu cámara')

// Waits for a pause while writing, because every change is drawn and read again.
const settledPhrase = ref(phrase.value)
let timer: ReturnType<typeof setTimeout> | undefined
watch(phrase, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => (settledPhrase.value = value), 350)
})
onScopeDispose(() => clearTimeout(timer))

const drawnPhrase = computed(() => (shape.value === 'card' ? settledPhrase.value.trim() : ''))
const drawn = shallowRef<FinishedQr | null>(null)
const finished = computed(() => (phrase.value === settledPhrase.value ? drawn.value : null))
const printed = computed(() => {
  const size = finished.value?.layout.printMm
  return size && { width: centimeters(size.width), height: centimeters(size.height), code: centimeters(size.code) }
})

function download(format: 'png' | 'svg') {
  if (!finished.value) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(finished.value[format])
  link.download = `micartita-${shape.value === 'card' ? 'tarjetita' : 'qr'}.${format}`
  link.click()
  // Some browsers read the file after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

function print() {
  window.print()
}

function centimeters(mm: number): string {
  return (mm / 10).toLocaleString('es-MX', { maximumFractionDigits: 1 })
}
</script>

<template>
  <main v-if="page.status === 'loading'" class="message">
    <p role="status">
      Buscando tu carta…
    </p>
  </main>

  <main v-else-if="page.status === 'signed-out'" class="message">
    <h1>Inicia sesión para ver este QR</h1>
    <p>Solo tú puedes abrir esta página.</p>
    <a :href="loginUrl">Iniciar sesión</a>
  </main>

  <main v-else-if="page.status === 'draft'" class="message">
    <h1>Tu carta todavía es un borrador</h1>
    <p>El QR se crea al publicarla, porque hasta entonces tiene su enlace.</p>
  </main>

  <main v-else-if="page.status === 'failed'" class="message">
    <h1>No pudimos abrir tu carta</h1>
    <p>{{ page.message }}</p>
    <button type="button" class="button" @click="load">
      Intentar de nuevo
    </button>
  </main>

  <main v-else class="qr-page">
    <header>
      <h1>El QR de tu carta</h1>
      <p v-if="page.excerpt" class="excerpt">
        {{ page.excerpt }}
      </p>
    </header>

    <ThemedQr
      class="preview"
      :style="{ '--print-width': `${finished?.layout.printMm.width}mm` }"
      :kit="page.kit"
      :url="page.url"
      :phrase="drawnPhrase"
      @change="drawn = $event"
    />

    <section class="controls" aria-label="Opciones del QR">
      <fieldset class="shapes">
        <legend>Qué quieres descargar</legend>
        <label><input v-model="shape" type="radio" value="card" /><span>Tarjetita</span></label>
        <label><input v-model="shape" type="radio" value="qr" /><span>Solo el QR</span></label>
      </fieldset>

      <label v-if="shape === 'card'" class="phrase">
        <span>Frase de la tarjetita</span>
        <input v-model="phrase" type="text" :maxlength="MAX_PHRASE_LENGTH" autocomplete="off" />
      </label>

      <p v-if="finished && !finished.decorated" class="hint" role="status">
        Con todos los adornos este QR no se leía bien, así que usamos una versión más sencilla.
      </p>

      <div class="actions">
        <button type="button" class="button main" :disabled="!finished" @click="download('png')">
          Descargar en PNG
        </button>
        <button type="button" class="button" :disabled="!finished" @click="download('svg')">
          Descargar en SVG
        </button>
        <button type="button" class="button" :disabled="!finished" @click="print">
          Imprimir
        </button>
      </div>

      <p class="hint">
        <template v-if="printed">
          Mide {{ printed.width }} × {{ printed.height }} cm, con el código de {{ printed.code }}&nbsp;cm.
          Imprime al 100&nbsp;%, sin ajustar a la página, y escanéalo antes de entregarlo.
        </template>
        <template v-else>
          Comprobando que el QR se lea…
        </template>
      </p>
      <p class="hint">
        Abre <a :href="page.url">{{ page.url.replace('https://', '') }}</a>
      </p>
    </section>
  </main>
</template>

<style scoped>
.qr-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  max-width: 26rem;
  margin: 0 auto;
  padding: 1.75rem 1.25rem 3rem;
}

h1 {
  margin: 0;
  font: 500 2.75rem / 1 Caveat, cursive;
}

.excerpt {
  overflow: hidden;
  margin: 0.5rem 0 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.controls {
  display: grid;
  align-content: start;
  gap: 1.25rem;
}

.shapes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin: 0;
  padding: 0;
  border: 0;
}

.shapes legend,
.phrase span {
  margin-bottom: 0.375rem;
  padding: 0;
  font-weight: 600;
}

.shapes label {
  position: relative;
}

.shapes input {
  position: absolute;
  inset: 0;
  opacity: 0;
}

.shapes span {
  display: grid;
  place-items: center;
  min-height: 2.75rem;
  border: 1.5px solid #4a2c2a;
}

.shapes label:first-of-type span {
  border-right: 0;
  border-radius: 0.5rem 0 0 0.5rem;
}

.shapes label:last-of-type span {
  border-radius: 0 0.5rem 0.5rem 0;
}

.shapes input:checked + span {
  color: #fbf3e4;
  background: #4a2c2a;
}

.shapes input:focus-visible + span {
  outline: 3px solid #b5543f;
  outline-offset: 3px;
}

.phrase {
  display: grid;
}

.phrase input {
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.25rem 0.75rem;
  border: 1.5px solid #4a2c2a;
  border-radius: 0.5rem;
  color: inherit;
  background: #fbf3e4;
  font: inherit;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.button {
  min-height: 2.75rem;
  padding: 0.5rem;
  border: 1.5px solid #4a2c2a;
  border-radius: 0.5rem;
  color: #4a2c2a;
  background: transparent;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.button.main {
  grid-column: 1 / -1;
  color: #fbf3e4;
  background: #4a2c2a;
}

.button:disabled {
  opacity: 0.5;
  cursor: default;
}

.hint {
  margin: 0;
  overflow-wrap: anywhere;
}

@media (min-width: 52rem) {
  .qr-page {
    grid-template-columns: minmax(0, 26rem) minmax(0, 22rem);
    gap: 2rem 4rem;
    justify-content: center;
    max-width: none;
    padding-top: 3.5rem;
  }

  header {
    grid-column: 1 / -1;
  }

  .controls {
    align-content: center;
  }
}

/* On paper there is only the QR, at its real size. */
@media print {
  .qr-page {
    display: block;
    padding: 1cm 0 0;
  }

  .qr-page > :not(.preview) {
    display: none;
  }

  .preview {
    width: var(--print-width);
    margin: 0 auto;
    print-color-adjust: exact;
  }
}
</style>
