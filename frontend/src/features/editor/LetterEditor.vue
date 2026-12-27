<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { Letter } from '@/shared/contracts'

import AdjustPanel from './components/AdjustPanel.vue'
import DecoratePanel from './components/DecoratePanel.vue'
import PaperPanel from './components/PaperPanel.vue'
import PhotoPanel from './components/PhotoPanel.vue'
import PreviewDialog from './components/PreviewDialog.vue'
import PublishDialog from './components/PublishDialog.vue'
import PublishedLetter from './components/PublishedLetter.vue'
import ReopenDialog from './components/ReopenDialog.vue'
import SelectionBar from './components/SelectionBar.vue'
import SheetStage from './components/SheetStage.vue'
import StickerPanel from './components/StickerPanel.vue'
import TextPanel from './components/TextPanel.vue'
import ToolBar from './components/ToolBar.vue'
import TopBar from './components/TopBar.vue'
import VersionChoice from './components/VersionChoice.vue'
import { useKeyboardInset } from './editor/useKeyboardInset'
import { provideLetterEditor } from './editor/useLetterEditor'
import { useKeyboard } from './gestures/useKeyboard'
import { openProblem, saveProblem } from './model/save-message'
import type { LetterStorage } from './storage/types'

const props = defineProps<{
  /** Where the letter is kept. The editor doesn't know whether it is the API or this tab. */
  storage: LetterStorage
  /** The letter to open. Without it, the editor starts a new one. */
  letterId?: string
  /** What a new letter starts from, instead of an empty sheet. */
  initialLetter?: Letter
  /** Page to sign in, when the storage needs a session. */
  signInUrl?: string
}>()

const emit = defineEmits<{
  /** A new letter was saved for the first time. */
  created: [id: string]
  /** The letter was published and this is its address. */
  published: [url: string]
}>()

defineSlots<{
  /** A link to leave the editor, at the start of the top bar. */
  back?: () => unknown
  /** A notice above the sheet. */
  notice?: () => unknown
  /** More actions under the QR of a published letter. */
  published?: () => unknown
}>()

const editor = provideLetterEditor({
  storage: props.storage,
  letterId: props.letterId ?? null,
  initialLetter: props.initialLetter,
  onCreated: (id) => emit('created', id),
  onPublished: (url) => emit('published', url),
})
const { phase, panel, kit, selected, saveState, restored, hasPhotoProblem } = editor
useKeyboard(editor)
const keyboardInset = useKeyboardInset()

const dialog = ref<'preview' | 'publish' | 'reopen' | null>(null)

const failedToOpen = computed(() =>
  phase.value.kind === 'failed'
    ? { kind: phase.value.error.kind, ...openProblem(phase.value.error.kind) }
    : null,
)
const failedToSave = computed(() => {
  if (saveState.value.status !== 'failed') return null
  const { kind } = saveState.value.error
  return { kind, help: saveProblem(kind, !editor.isAtRisk()) }
})

function warnBeforeLeaving(event: BeforeUnloadEvent) {
  if (editor.isAtRisk()) event.preventDefault()
}

/** Phones close pages in the background without a word, so this is the moment to save. */
function saveNow() {
  editor.retrySave()
}

/** A dialog is about what was on the screen, and says nothing about what comes next. */
watch(
  () => phase.value.kind,
  () => (dialog.value = null),
)

onMounted(() => {
  void editor.open()
  window.addEventListener('beforeunload', warnBeforeLeaving)
  window.addEventListener('online', saveNow)
  document.addEventListener('visibilitychange', saveNow)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', warnBeforeLeaving)
  window.removeEventListener('online', saveNow)
  document.removeEventListener('visibilitychange', saveNow)
})
</script>

<template>
  <div class="editor" :style="keyboardInset">
    <div class="layout">
      <div v-if="phase.kind === 'loading'" class="screen" role="status">
        <p>Abriendo la carta…</p>
        <div class="corner">
          <slot name="back" />
        </div>
      </div>

      <div v-else-if="failedToOpen" class="screen">
        <h1>{{ failedToOpen.title }}</h1>
        <p>{{ failedToOpen.help }}</p>
        <a
          v-if="failedToOpen.kind === 'signed-out' && signInUrl"
          class="primary"
          :href="signInUrl"
        >
          Entrar
        </a>
        <button
          v-else-if="failedToOpen.kind !== 'not-found'"
          type="button"
          class="primary"
          @click="editor.open()"
        >
          Intentar de nuevo
        </button>
        <div class="corner">
          <slot name="back" />
        </div>
      </div>

      <div v-else-if="phase.kind === 'conflict'" class="screen">
        <h1>Hay dos versiones de esta carta</h1>
        <p>
          En este dispositivo quedaron cambios sin guardar, y después la carta se guardó desde otro
          lugar. ¿Con cuál sigues? La otra se pierde.
        </p>
        <VersionChoice
          :on-device="phase.choice.onDevice"
          :saved="phase.choice.saved"
          :photo-url="editor.photoUrl"
          @choose="editor.resolveConflict"
        />
      </div>

      <div v-else-if="phase.kind === 'published'" class="scroll">
        <PublishedLetter :url="phase.url" :theme="kit" @edit="dialog = 'reopen'">
          <slot name="published" />
        </PublishedLetter>
        <ReopenDialog v-if="dialog === 'reopen'" :reopen="editor.reopen" @close="dialog = null" />
      </div>

      <template v-else>
        <div class="head">
          <TopBar @preview="dialog = 'preview'" @publish="dialog = 'publish'">
            <template #back>
              <slot name="back" />
            </template>
          </TopBar>
          <div v-if="failedToSave" class="banner" role="alert">
            <p>{{ failedToSave.help }}</p>
            <a
              v-if="failedToSave.kind === 'signed-out' && signInUrl"
              :href="signInUrl"
              target="_blank"
            >
              Entrar
            </a>
            <button type="button" @click="editor.retrySave()">
              Reintentar
            </button>
          </div>
          <div v-else-if="restored" class="banner" role="status">
            <p>Recuperamos lo que habías escrito en este dispositivo.</p>
            <button type="button" @click="restored = false">
              Entendido
            </button>
          </div>
          <div v-if="hasPhotoProblem" class="banner" role="alert">
            <p>No pudimos abrir esa foto. Prueba con otra, en JPG o PNG.</p>
            <button type="button" @click="hasPhotoProblem = false">
              Entendido
            </button>
          </div>
          <slot name="notice" />
        </div>

        <SheetStage class="stage" />

        <div class="side">
          <TextPanel v-if="panel === 'text' && selected" :key="selected.key" />
          <PhotoPanel v-else-if="panel === 'photo'" />
          <AdjustPanel v-else-if="panel === 'adjust'" />
          <template v-else>
            <PaperPanel v-if="panel === 'paper'" />
            <StickerPanel v-else-if="panel === 'stickers'" />
            <DecoratePanel v-else-if="panel === 'decorate'" />
            <SelectionBar v-else />
            <ToolBar />
          </template>
        </div>

        <PreviewDialog v-if="dialog === 'preview'" @close="dialog = null" />
        <PublishDialog v-if="dialog === 'publish'" @close="dialog = null" />
      </template>
    </div>
  </div>
</template>

<style scoped src="./components/actions.css" />
<style scoped>
.editor {
  container-type: inline-size;
  height: 100%;
  background: #e9dfd0;
  color: #4a2c2a;
}

.layout {
  display: grid;
  grid-template: 'head' auto 'stage' minmax(0, 1fr) 'tools' auto / minmax(0, 1fr);
  height: 100%;
  overflow: hidden;
}

.head {
  grid-area: head;
  z-index: 1;
  background: #fbf6ec;
  box-shadow: 0 1px 0 rgb(74 44 42 / 14%);
}

.stage {
  grid-area: stage;
}

.side {
  grid-area: tools;
  z-index: 1;
  padding-bottom: env(safe-area-inset-bottom);
  background: #fbf6ec;
  box-shadow: 0 -1px 0 rgb(74 44 42 / 14%);
}

/* With room to spare, the tools stay open at the side of the sheet. */
@container (width >= 56rem) {
  .layout {
    grid-template: 'head head' auto 'tools stage' minmax(0, 1fr) / 23rem minmax(0, 1fr);
  }

  .side {
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
    gap: 0.75rem;
    overflow-y: auto;
    padding-top: 0.5rem;
    box-shadow: 1px 0 0 rgb(74 44 42 / 14%);
  }
}

.banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.25rem 1rem;
  border-top: 1px solid rgb(74 44 42 / 14%);
  background: #f6e3cf;
  font-size: 0.875rem;
  line-height: 1.4;
}

.banner p {
  flex: 1;
  margin: 0.25rem 0;
  text-wrap: pretty;
}

.banner :is(a, button) {
  display: grid;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: 600 0.875rem system-ui, sans-serif;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.screen,
.scroll {
  grid-area: 1 / 1 / -1 / -1;
}

.scroll {
  overflow-y: auto;
}

.screen {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.75rem;
  padding: 1.5rem;
  text-align: center;
}

.corner {
  position: absolute;
  top: 0.375rem;
  left: 0.5rem;
}

.screen h1 {
  margin: 0;
  font: 500 2.5rem / 1.1 Caveat, cursive;
}

.screen p {
  max-width: 36ch;
  margin: 0 0 0.5rem;
}
</style>
