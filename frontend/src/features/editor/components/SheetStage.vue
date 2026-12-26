<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import { elementBox, LetterCanvas } from '@/shared/letter-canvas'

import { useLetterEditor } from '../editor/useLetterEditor'
import { canStretch } from '../gestures/placement'
import { useGestures } from '../gestures/useGestures'
import { lineHeight, type Keyed } from '../model/draft'
import { elementLabel } from '../model/labels'
import EditorIcon from './EditorIcon.vue'

const editor = useLetterEditor()
const { draft, kit, selected, selectedKey, panel, caret, viewCenter } = editor

const viewport = useTemplateRef<HTMLElement>('viewport')
const sheet = useTemplateRef<HTMLElement>('sheet')
const gestures = useGestures(editor, { viewport, sheet })

/** What decides how tall a text is. The heights of the letter that was opened are trusted. */
function shapeOf(element: Keyed): string {
  return element.type === 'text'
    ? [kit.value.theme.font, element.width, element.fontSize, element.text].join('|')
    : ''
}
const trusted = new Map(draft.value.elements.map((element) => [element.key, shapeOf(element)]))

function measureTexts() {
  const width = sheet.value?.offsetWidth
  if (!width) return
  for (const element of draft.value.elements) {
    if (element.type !== 'text' || trusted.get(element.key) === shapeOf(element)) continue
    trusted.delete(element.key)
    const words = sheet.value?.querySelector<HTMLElement>(`[data-element-id="${element.key}"] > p`)
    // offsetHeight rounds to the pixel, and the box can never be shorter than its words.
    const needed = words ? (words.offsetHeight + 0.5) / width : 0
    editor.setTextHeight(element.key, Math.max(needed, lineHeight(element.fontSize)))
  }
}
watch(draft, measureTexts, { flush: 'post', immediate: true })

function updateCenter() {
  if (!viewport.value || !sheet.value?.offsetWidth) return
  const middle = viewport.value.scrollTop + viewport.value.clientHeight / 2
  viewCenter.value = (middle - sheet.value.offsetTop) / sheet.value.offsetWidth
}

/** What has to stay in sight: the line being written, or the element that a panel changes. */
function focusArea(): DOMRect | undefined {
  const drawn = sheet.value?.querySelector(`[data-element-id="${selectedKey.value}"]`)
  const words = drawn?.querySelector('p')?.firstChild
  if (panel.value !== 'text' || !words?.nodeValue) return drawn?.getBoundingClientRect()

  const end = Math.min(Math.max(caret.value, 1), words.nodeValue.length)
  const letter = document.createRange()
  letter.setStart(words, end - 1)
  letter.setEnd(words, end)
  return [...(letter.getClientRects?.() ?? [])].at(-1) ?? drawn?.getBoundingClientRect()
}

/** Keeps it above the panel and the keyboard. */
function revealFocus() {
  const area = panel.value ? focusArea() : undefined
  if (!area || !viewport.value) return
  const view = viewport.value.getBoundingClientRect()
  const margin = 32
  if (area.bottom > view.bottom - margin) {
    viewport.value.scrollTop += Math.min(
      area.bottom - view.bottom + margin,
      // Something taller than the screen shows its top.
      Math.max(area.top - view.top - margin, 0),
    )
  } else if (area.top < view.top + margin) {
    viewport.value.scrollTop -= view.top + margin - area.top
  }
}
watch([panel, caret, () => panel.value === 'text' && draft.value], revealFocus, { flush: 'post' })

/** The button that had the focus goes away with its panel. */
watch(
  panel,
  (opened) => {
    if (opened !== null || document.activeElement !== document.body) return
    viewport.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({
      preventScroll: true,
    })
  },
  { flush: 'post' },
)

const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
  updateCenter()
  revealFocus()
})
onMounted(() => {
  if (viewport.value) resizes?.observe(viewport.value)
  // A font that arrives late changes where the lines break.
  document.fonts?.addEventListener('loadingdone', measureTexts)
})
onBeforeUnmount(() => {
  resizes?.disconnect()
  document.fonts?.removeEventListener('loadingdone', measureTexts)
})
</script>

<template>
  <div
    ref="viewport"
    class="stage"
    @scroll.passive="updateCenter"
    @pointerdown="gestures.onPointerDown"
    @pointermove="gestures.onPointerMove"
    @pointerup="gestures.onPointerUp"
    @pointercancel="gestures.onPointerCancel"
    @touchmove="gestures.onTouchMove"
    @click="gestures.onTap"
  >
    <div ref="sheet" class="sheet">
      <!-- The buttons below say the same to a screen reader, and they can be used. -->
      <LetterCanvas
        class="canvas"
        aria-hidden="true"
        :letter="draft"
        :theme="kit"
        :photo-url="editor.photoUrl"
        :element-id="(_, index) => draft.elements[index]!.key"
      />

      <div class="layer" role="group" aria-label="Elementos de la carta">
        <button
          v-for="element in draft.elements"
          :key="element.key"
          type="button"
          class="target"
          :class="{ selected: element.key === selectedKey, writing: panel === 'text' }"
          :style="elementBox(element)"
          :data-key="element.key"
          :aria-pressed="element.key === selectedKey"
          :aria-label="elementLabel(element)"
          @dragstart.prevent
        >
          <span
            v-if="element.type === 'text' && element.text === ''"
            class="hint"
            :style="{
              '--font-size': element.fontSize,
              color: kit.theme.ink,
              fontFamily: `'${kit.theme.font}', cursive`,
            }"
          >
            {{ element.hint ?? 'Escribe algo' }}
          </span>
        </button>

        <div v-if="selected" class="frame" :style="elementBox(selected)" aria-hidden="true">
          <template v-if="panel !== 'text'">
            <span v-if="canStretch(selected)" class="handle stretch" data-handle="stretch" />
            <span class="handle resize" data-handle="resize"><EditorIcon name="resize" /></span>
            <span class="handle rotate" data-handle="rotate"><EditorIcon name="rotate" /></span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  overflow: hidden auto;
  padding: 1.25rem 1.0625rem 4rem;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.sheet {
  position: relative;
  width: min(100%, 32rem);
  margin: 0 auto;
}

.canvas {
  box-shadow: 0 1px 2px rgb(60 40 20 / 22%), 0 12px 28px rgb(60 40 20 / 16%);
}

.layer {
  container-type: size;
  position: absolute;
  inset: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.target {
  position: absolute;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: start;
  cursor: pointer;
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
}

/* Small decorations still need room for a finger. */
.target::after {
  content: '';
  position: absolute;
  inset: min(0px, calc((100% - 2.75rem) / 2));
}

.target.selected {
  z-index: 1;
  cursor: move;
  touch-action: none;
}

.target.selected.writing {
  touch-action: pan-y;
}

.target:focus-visible {
  outline-offset: 5px;
}

/* The frame already shows where the focus is. */
.target.selected:focus-visible {
  outline: none;
}

.hint {
  display: block;
  overflow: hidden;
  font-size: calc(var(--font-size) * 100cqw);
  line-height: 1.3;
  white-space: nowrap;
  opacity: 0.62;
}

.frame {
  position: absolute;
  z-index: 2;
  outline: 1.5px solid #b5543f;
  outline-offset: 4px;
  box-shadow: 0 0 0 5.5px rgb(255 255 255 / 45%);
  pointer-events: none;
}

.handle {
  position: absolute;
  display: grid;
  place-items: center;
  width: 1.875rem;
  height: 1.875rem;
  border-radius: 50%;
  color: #fff;
  background: #b5543f;
  box-shadow: 0 1px 4px rgb(40 20 10 / 35%);
  pointer-events: auto;
  touch-action: none;
}

.handle::after {
  content: '';
  position: absolute;
  inset: -0.4375rem;
}

.handle svg {
  width: 1.125rem;
  height: 1.125rem;
}

.resize {
  right: -1.25rem;
  bottom: -1.25rem;
  cursor: nwse-resize;
}

.rotate {
  bottom: -1.25rem;
  left: -1.25rem;
  cursor: grab;
}

.stretch {
  top: calc(50% - 1.125rem);
  right: -0.75rem;
  width: 0.875rem;
  height: 2.25rem;
  border-radius: 1rem;
  cursor: ew-resize;
}
</style>
