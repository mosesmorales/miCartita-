import { onBeforeUnmount, onMounted } from 'vue'

import type { LetterEditor } from '../editor/useLetterEditor'
import { clamp } from '../model/draft'
import { scaleElement } from './placement'

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Shortcuts for a laptop. They never fire while writing in a field or inside a dialog. */
export function useKeyboard(editor: LetterEditor) {
  function onKeyDown(event: KeyboardEvent) {
    const { target } = event
    if (editor.phase.value.kind !== 'writing' || event.defaultPrevented) return
    if (!(target instanceof HTMLElement) || target.closest('input, textarea, select, dialog')) return

    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase()
      if (key === 'z') run(event, event.shiftKey ? editor.redo : editor.undo)
      else if (key === 'y') run(event, editor.redo)
      return
    }

    const key = editor.selectedKey.value
    if (event.altKey || key === null) return
    const arrow = ARROWS[event.key]
    if (arrow) {
      const distance = event.shiftKey ? 0.05 : 0.01
      run(event, () => move(key, arrow[0] * distance, arrow[1] * distance))
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      run(event, () => editor.remove(key))
    } else if (event.key === 'Escape') {
      run(event, () => editor.select(null))
    } else if (event.key === '+' || event.key === '-') {
      const factor = event.key === '+' ? 1.05 : 1 / 1.05
      run(event, () => editor.update(key, (element) => scaleElement(element, factor), 'size'))
    }
  }

  function run(event: KeyboardEvent, action: () => void) {
    event.preventDefault()
    action()
  }

  function move(key: string, x: number, y: number) {
    const ratio = editor.draft.value.sheetRatio
    editor.update(
      key,
      (element) => ({
        ...element,
        x: clamp(element.x + x, 0, 1),
        y: clamp(element.y + y / ratio, 0, 1),
      }),
      'move',
    )
  }

  onMounted(() => window.addEventListener('keydown', onKeyDown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
}
