import { computed, inject, onScopeDispose, provide, ref, shallowRef, type InjectionKey } from 'vue'

import type { Letter, LetterElement } from '@/shared/contracts'
import { getFullestTheme, getLatestThemes, getTheme, type ThemeKit } from '@/shared/themes'

import {
  addElement,
  applyDecoration,
  changeTheme,
  contentRatio,
  createDraft,
  duplicateElement,
  findElement,
  fitText,
  isEmptyDraft,
  isOverflowing,
  LIMITS,
  lineHeight,
  newKey,
  removeElement,
  reorderElement,
  resizeSheet,
  toDraft,
  toLetter,
  updateElement,
  type Draft,
  type Keyed,
  type Step,
} from '../model/draft'
import { amend, commit, createHistory, redo, undo, type CommitOptions } from '../model/history'
import { shrinkPhoto, UnreadablePhotoError } from '../photos/shrink-photo'
import type { SaveState } from '../saving/autosave'
import { createLetterSync, type OpenedLetter } from '../saving/letter-sync'
import { toStorageError, type StorageError } from '../storage/errors'
import type { LetterStorage, PublishOptions } from '../storage/types'

export type Panel = 'paper' | 'stickers' | 'decorate' | 'text' | 'photo' | 'adjust'

export type Phase =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed'; readonly error: StorageError }
  | { readonly kind: 'conflict'; readonly choice: Extract<OpenedLetter, { kind: 'conflict' }> }
  | { readonly kind: 'writing' }
  | { readonly kind: 'published'; readonly url: string }

export interface LetterEditorOptions {
  storage: LetterStorage
  letterId: string | null
  /** What a new letter starts from. Without it, an empty sheet. */
  initialLetter?: Letter
  onCreated: (id: string) => void
  onPublished: (url: string) => void
}

const PHOTO_WIDTH = 0.5
/** Height of an instant photo over its width, frame included. */
const PHOTO_SHAPE = 1.18
const TAPE = { width: 0.36, height: 0.085 }
const STICKER_WIDTH = 0.24

export type LetterEditor = ReturnType<typeof createLetterEditor>

const EDITOR: InjectionKey<LetterEditor> = Symbol('letter editor')

/** The state of one editor. Its components get it with useLetterEditor(). */
export function provideLetterEditor(options: LetterEditorOptions): LetterEditor {
  const editor = createLetterEditor(options)
  provide(EDITOR, editor)
  return editor
}

export function useLetterEditor(): LetterEditor {
  const editor = inject(EDITOR)
  if (!editor) throw new Error('This component only works inside LetterEditor')
  return editor
}

export function createLetterEditor(options: LetterEditorOptions) {
  const { storage } = options
  const themes = getLatestThemes()

  const phase = shallowRef<Phase>({ kind: 'loading' })
  const history = shallowRef(createHistory(createDraft(themes[0]!)))
  /** The draft while a finger is still moving something. It becomes a step at the end. */
  const live = shallowRef<Draft | null>(null)
  const draft = computed(() => live.value ?? history.value.present)
  const kit = computed(() => getTheme(draft.value.theme.id, draft.value.theme.version))
  const letter = computed(() => toLetter(draft.value))

  const selectedKey = ref<string | null>(null)
  const selected = computed(() => findElement(draft.value, selectedKey.value))
  const panel = ref<Panel | null>(null)
  /** Where the author is writing inside the selected text. */
  const caret = ref(0)
  const saveState = shallowRef<SaveState>({ status: 'saved' })
  const restored = ref(false)
  const isAddingPhoto = ref(false)
  const hasPhotoProblem = ref(false)
  /** Middle of what is on the screen, in sheet widths. New elements appear there. */
  const viewCenter = ref(0.5)

  const sync = createLetterSync({
    storage,
    onState: (state) => {
      saveState.value = state
      // Published from another tab: there is nothing left to edit here.
      if (state.status === 'failed' && state.error.kind === 'published') void open()
    },
    onCreated(id) {
      letterId = id
      options.onCreated(id)
    },
  })
  let { letterId } = options
  onScopeDispose(() => void sync.close())

  function start(next: Draft) {
    // Fails here, where it can be explained, if this version of the site has no such theme.
    const { theme } = getFullestTheme(next.theme.id, next.theme.version)
    // An older draft also gets the new stickers of its paper. It is saved with its next change.
    history.value = createHistory({ ...next, theme: { id: theme.id, version: theme.version } })
    live.value = null
    select(null)
    phase.value = { kind: 'writing' }
  }

  async function open(): Promise<void> {
    phase.value = { kind: 'loading' }
    try {
      const opened = await sync.open(letterId)
      if (opened.kind === 'conflict') {
        phase.value = { kind: 'conflict', choice: opened }
      } else if (opened.kind === 'published') {
        start(toDraft(opened.stored.letter))
        phase.value = { kind: 'published', url: opened.stored.url ?? '' }
      } else if (opened.kind === 'blank') {
        start(options.initialLetter ? toDraft(options.initialLetter) : createDraft(themes[0]!))
      } else {
        start(toDraft(opened.letter))
        if (opened.restored) resume()
      }
    } catch (error) {
      phase.value = { kind: 'failed', error: toStorageError(error) }
    }
  }

  /** The changes come from this device, so they still have to be saved. */
  function resume() {
    restored.value = true
    sync.change(history.value.present)
  }

  function resolveConflict(keep: 'device' | 'saved') {
    if (phase.value.kind !== 'conflict') return
    const { choice } = phase.value
    if (keep === 'saved') choice.discardDevice()
    start(toDraft(keep === 'saved' ? choice.saved : choice.onDevice))
    if (keep === 'device') resume()
  }

  function change(next: Draft, commitOptions?: CommitOptions) {
    live.value = null
    const before = history.value
    history.value = commit(before, next, commitOptions)
    if (history.value !== before) sync.change(history.value.present)
  }

  function preview(next: Draft | null) {
    live.value = next
  }

  function finishPreview() {
    if (live.value) change(live.value)
  }

  /** The canvas measured a text. It completes the change that caused it, in the same step. */
  function setTextHeight(key: string, height: number) {
    if (live.value) {
      live.value = fitText(live.value, key, height)
      return
    }
    const before = history.value
    history.value = amend(before, fitText(before.present, key, height))
    if (history.value !== before) sync.change(history.value.present)
  }

  function step(move: typeof undo) {
    live.value = null
    const before = history.value
    history.value = move(before)
    if (history.value === before) return
    if (selectedKey.value && !selected.value) select(null)
    sync.change(history.value.present)
  }

  function select(key: string | null) {
    if (key === selectedKey.value) return
    selectedKey.value = key
    if (key === null || panel.value !== 'adjust') panel.value = null
  }

  function openPanel(next: Panel | null) {
    if (next === 'paper' || next === 'stickers' || next === 'decorate') select(null)
    panel.value = next
  }

  function update(key: string, edit: (element: Keyed) => Keyed, mergeKey?: string) {
    const next = updateElement(draft.value, key, edit)
    change(next, mergeKey ? { mergeKey: `${mergeKey}:${key}` } : undefined)
  }

  function add(element: LetterElement & { hint?: string }): string {
    const key = newKey()
    change(addElement(draft.value, { ...element, key }))
    select(key)
    return key
  }

  /** Where the author is looking, moved a little so that new elements don't pile up. */
  function placeInView() {
    const { sheetRatio, elements } = draft.value
    const shift = ((elements.length % 3) - 1) * 0.12
    const middle = Math.min(Math.max(viewCenter.value, 0.1), sheetRatio - 0.1)
    return { x: 0.5 + shift, y: middle / sheetRatio, rotation: 0 }
  }

  function addText() {
    const fontSize = 0.067
    add({
      ...placeInView(),
      type: 'text',
      text: '',
      hint: 'Escribe algo',
      x: 0.5,
      width: 0.7,
      height: lineHeight(fontSize) / draft.value.sheetRatio,
      fontSize,
    })
    openPanel('text')
  }

  function addSticker(sticker: string) {
    const height = STICKER_WIDTH / draft.value.sheetRatio
    add({ ...placeInView(), type: 'sticker', sticker, width: STICKER_WIDTH, height })
  }

  function addTape() {
    const height = TAPE.height / draft.value.sheetRatio
    add({ ...placeInView(), type: 'tape', width: TAPE.width, height, rotation: -4 })
  }

  async function addPhoto(file: Blob): Promise<void> {
    hasPhotoProblem.value = false
    isAddingPhoto.value = true
    let photo: Blob
    try {
      photo = await shrinkPhoto(file)
    } catch (error) {
      if (!(error instanceof UnreadablePhotoError)) throw error
      hasPhotoProblem.value = true
      return
    } finally {
      isAddingPhoto.value = false
    }
    const height = (PHOTO_WIDTH * PHOTO_SHAPE) / draft.value.sheetRatio
    add({
      ...placeInView(),
      type: 'photo',
      photoId: sync.addPhoto(photo),
      width: PHOTO_WIDTH,
      height,
      rotation: -3,
    })
  }

  return {
    storage,
    themes,
    phase,
    draft,
    kit,
    letter,
    selectedKey,
    selected,
    panel,
    caret,
    saveState,
    restored,
    isAddingPhoto,
    hasPhotoProblem,
    viewCenter,
    canUndo: computed(() => history.value.past.length > 0),
    canRedo: computed(() => history.value.future.length > 0),
    isFull: computed(() => draft.value.elements.length >= LIMITS.elements),
    isEmpty: computed(() => isEmptyDraft(draft.value)),
    isOverflowing: computed(() => isOverflowing(draft.value)),
    shortestSheet: computed(() => contentRatio(draft.value)),
    open,
    resolveConflict,
    select,
    openPanel,
    preview,
    finishPreview,
    update,
    setTextHeight,
    addText,
    addSticker,
    addTape,
    addPhoto,
    undo: () => step(undo),
    redo: () => step(redo),
    photoUrl: sync.photoUrl,
    retrySave: sync.retry,
    isAtRisk: sync.isAtRisk,
    lastPublication: sync.lastPublication,
    remove(key: string) {
      change(removeElement(draft.value, key))
      select(null)
    },
    duplicate(key: string) {
      const copyKey = newKey()
      change(duplicateElement(draft.value, key, copyKey))
      if (findElement(draft.value, copyKey)) select(copyKey)
    },
    reorder: (key: string, move: Step) => change(reorderElement(draft.value, key, move)),
    setTheme: (next: ThemeKit) => change(changeTheme(draft.value, kit.value, next)),
    setSheetRatio: (ratio: number) =>
      change(resizeSheet(draft.value, ratio), { mergeKey: 'sheet' }),
    decorate: (elements: readonly LetterElement[]) =>
      change(applyDecoration(draft.value, elements)),
    async publish(publishOptions: PublishOptions): Promise<void> {
      try {
        const { url } = await sync.publish(history.value.present, publishOptions)
        select(null)
        phase.value = { kind: 'published', url }
        options.onPublished(url)
      } catch (error) {
        // An earlier try did arrive and only its answer was lost.
        if (toStorageError(error).kind !== 'published') throw error
        await open()
      }
    },
    /** Takes a published letter back to the sheet. Its address opens nothing meanwhile. */
    async reopen(): Promise<void> {
      if (letterId === null) return
      await storage.reopen(letterId)
      await open()
    },
  }
}
