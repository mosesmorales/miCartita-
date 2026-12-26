import { onScopeDispose, type Ref } from 'vue'

import type { LetterEditor } from '../editor/useLetterEditor'
import { findElement, updateElement, type Draft, type Keyed } from '../model/draft'
import { applyPlacement, stretch, toPlacement, type SheetSize } from './placement'
import { drag, pinch, resizeFromCenter, rotateAroundCenter, type Point } from './transform'

export type Handle = 'resize' | 'rotate' | 'stretch'

interface Gesture {
  readonly mode: Handle | 'move' | 'pinch'
  readonly key: string
  /** Everything is computed from how it was at the start, so errors never pile up. */
  readonly draft: Draft
  readonly element: Keyed
  readonly sheet: SheetSize
  readonly from: ReadonlyMap<number, Point>
}

/** Less than this is a tap, not a drag. */
const TAP_SLOP = 5
/** Dragging this close to the top or bottom scrolls the sheet. */
const SCROLL_EDGE = 48
const SCROLL_SPEED = 9

export interface GestureTargets {
  /** The area that scrolls. */
  viewport: Readonly<Ref<HTMLElement | null>>
  sheet: Readonly<Ref<HTMLElement | null>>
}

/**
 * Moves, turns and resizes the selected element. With a finger, only the
 * selected element follows it; the rest of the sheet scrolls as usual.
 */
export function useGestures(editor: LetterEditor, { viewport, sheet }: GestureTargets) {
  /**
   * Where each finger is, on the screen. The sheet can scroll underneath. While
   * there is no gesture, it holds the finger that a second one could join.
   */
  const pointers = new Map<number, Point>()
  let gesture: Gesture | null = null
  let moved = false
  let selectedBefore: string | null = null
  let frame = 0

  function onSheet(point: Point): Point {
    const { left, top } = sheet.value!.getBoundingClientRect()
    return { x: point.x - left, y: point.y - top }
  }

  function begin(mode: Gesture['mode'], key: string) {
    const element = findElement(editor.draft.value, key)
    if (!element || !sheet.value) return
    const { width } = sheet.value.getBoundingClientRect()
    gesture = {
      mode,
      key,
      draft: editor.draft.value,
      element,
      sheet: { width, height: width * editor.draft.value.sheetRatio },
      from: new Map([...pointers].map(([id, point]) => [id, onSheet(point)])),
    }
  }

  function apply() {
    if (!gesture) return
    const { mode, key, draft, element, sheet: size, from } = gesture
    const [first, second] = [...from].map(([id, start]) => [start, onSheet(pointers.get(id)!)] as const)
    if (!first) return

    const start = toPlacement(element, size)
    const change = {
      move: () => applyPlacement(element, drag(start, ...first), size),
      pinch: () =>
        second
          ? applyPlacement(element, pinch(start, [first[0], second[0]], [first[1], second[1]]), size)
          : element,
      resize: () => applyPlacement(element, resizeFromCenter(start, ...first), size),
      rotate: () => applyPlacement(element, rotateAroundCenter(start, ...first), size),
      stretch: () => stretch(element, ...first, size),
    }[mode]
    editor.preview(updateElement(draft, key, change))
  }

  function scrollNearEdge() {
    cancelAnimationFrame(frame)
    if (gesture?.mode !== 'move' || !moved || !viewport.value) return
    const [finger] = pointers.values()
    const { top, bottom } = viewport.value.getBoundingClientRect()
    if (!finger) return
    const direction = finger.y < top + SCROLL_EDGE ? -1 : finger.y > bottom - SCROLL_EDGE ? 1 : 0
    if (direction === 0) return

    const before = viewport.value.scrollTop
    viewport.value.scrollTop += direction * SCROLL_SPEED
    if (viewport.value.scrollTop === before) return
    apply()
    frame = requestAnimationFrame(scrollNearEdge)
  }

  function finish() {
    cancelAnimationFrame(frame)
    pointers.clear()
    gesture = null
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !(event.target instanceof Element)) return
    const point = { x: event.clientX, y: event.clientY }

    if (pointers.size > 0) {
      // Two fingers, anywhere on the sheet, pinch what is selected. It can be very small.
      const pinched = gesture?.key ?? editor.selectedKey.value
      if ((gesture && gesture.mode !== 'move') || pointers.size > 1 || !pinched) return
      if (editor.panel.value === 'text') return
      capture(event, point)
      moved = true
      begin('pinch', pinched)
      return
    }

    selectedBefore = editor.selectedKey.value
    moved = false
    const handle = event.target.closest<HTMLElement>('[data-handle]')?.dataset.handle
    if (handle && selectedBefore) {
      capture(event, point)
      begin(handle as Handle, selectedBefore)
      return
    }

    const key = event.target.closest<HTMLElement>('[data-key]')?.dataset.key
    if (event.pointerType === 'touch' && (!key || !canDragWithFinger(key))) {
      pointers.set(event.pointerId, point)
      return
    }
    if (!key) return
    if (key !== selectedBefore) editor.select(key)
    capture(event, point)
    begin('move', key)
  }

  /** While writing, one finger scrolls even over the text being written. */
  function canDragWithFinger(key: string): boolean {
    return key === editor.selectedKey.value && editor.panel.value !== 'text'
  }

  function capture(event: PointerEvent, point: Point) {
    pointers.set(event.pointerId, point)
    ;(event.target as Element).setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent) {
    const before = pointers.get(event.pointerId)
    if (!before) return
    const point = { x: event.clientX, y: event.clientY }
    if (!gesture) {
      pointers.set(event.pointerId, point)
      return
    }
    if (!moved && Math.hypot(point.x - before.x, point.y - before.y) < TAP_SLOP) return
    moved = true
    pointers.set(event.pointerId, point)
    apply()
    scrollNearEdge()
  }

  function onPointerUp(event: PointerEvent) {
    if (!pointers.delete(event.pointerId) || !gesture) return
    if (pointers.size > 0) {
      // One finger left: it keeps dragging from where things are now.
      begin('move', gesture.key)
      return
    }
    finish()
    editor.finishPreview()
  }

  function onPointerCancel(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return
    finish()
    editor.preview(null)
  }

  /** The browser scrolls with two fingers unless it is told not to. */
  function onTouchMove(event: TouchEvent) {
    if (gesture && event.cancelable) event.preventDefault()
  }

  /** A tap selects, and a tap on what was already selected opens what can be written in it. */
  function onTap(event: MouseEvent) {
    if (!(event.target instanceof Element)) return
    // The keyboard presses a button without any pointer before it.
    const byKeyboard = event.detail === 0
    if (moved && !byKeyboard) return
    if (event.target.closest('[data-handle]')) return
    const key = event.target.closest<HTMLElement>('[data-key]')?.dataset.key ?? null
    const wasSelected = byKeyboard ? editor.selectedKey.value : selectedBefore
    editor.select(key)

    const element = editor.selected.value
    const isEmptyText = element?.type === 'text' && element.text === ''
    if (!element || (key !== wasSelected && !isEmptyText)) return
    if (element.type === 'text' || element.type === 'photo') editor.openPanel(element.type)
  }

  onScopeDispose(finish)

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onTouchMove, onTap }
}
