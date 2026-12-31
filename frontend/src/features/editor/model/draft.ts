import type { Letter, LetterElement, TextElement } from '@/shared/contracts'
import type { ThemeKit } from '@/shared/themes'

/** What an element has only while the editor is open. The contract knows nothing of it. */
interface EditorFields {
  key: string
  /** What an empty text suggests to write. */
  hint?: string
}

export type Keyed<T extends LetterElement = LetterElement> = T & EditorFields

/** A letter being written. It may hold empty texts, which are never saved, and go past the end of
 * the longest sheet: toLetter keeps what fits. */
export interface Draft extends Letter {
  elements: Keyed[]
}

export const LIMITS = {
  sheetRatio: { min: 0.5, max: 6 },
  fontSize: { min: 0.045, max: 0.25 },
  minWidth: 0.06,
  elements: 200,
  textLength: 5000,
  captionLength: 60,
  altLength: 200,
} as const

/** Space kept under the last element when the sheet has to grow, in sheet widths. */
const BOTTOM_MARGIN = 0.1
const EMPTY_SHEET_RATIO = 1.6

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function newKey(): string {
  return crypto.randomUUID()
}

/** One line of text, in sheet widths. LetterCanvas draws the letters with this spacing. */
export function lineHeight(fontSize: number): number {
  return fontSize * 1.3
}

/** A sheet with the three parts of a letter ready to be filled in. */
export function createDraft({ theme }: ThemeKit): Draft {
  const text = (hint: string, x: number, y: number, width: number, fontSize: number) => ({
    key: newKey(),
    hint,
    type: 'text' as const,
    text: '',
    x,
    y,
    width,
    height: lineHeight(fontSize) / EMPTY_SHEET_RATIO,
    rotation: 0,
    fontSize,
  })
  return {
    schemaVersion: 1,
    theme: { id: theme.id, version: theme.version },
    sheetRatio: EMPTY_SHEET_RATIO,
    elements: [
      text('¿Para quién es?', 0.5, 0.135, 0.82, 0.084),
      text('Escribe tu carta aquí', 0.5, 0.24, 0.82, 0.067),
      text('¿Quién la firma?', 0.66, 0.8, 0.5, 0.078),
    ],
  }
}

export function toDraft(letter: Letter): Draft {
  return { ...letter, elements: letter.elements.map((element) => ({ ...element, key: newKey() })) }
}

/**
 * What gets saved: no keys, no empty texts, and nothing outside what the
 * contract allows. `photoIds` swaps the photos that were uploaded meanwhile.
 */
export function toLetter(draft: Draft, photoIds: ReadonlyMap<string, string> = new Map()): Letter {
  return {
    schemaVersion: 1,
    theme: { id: draft.theme.id, version: draft.theme.version },
    sheetRatio: round(draft.sheetRatio),
    elements: draft.elements.filter(hasContent).map((keyed) => {
      const { y, height } = bringInside(keyed)
      const element: LetterElement & Partial<EditorFields> = {
        ...keyed,
        x: round(clamp(keyed.x, 0, 1)),
        y: round(clamp(y, 0, 1)),
        width: round(clamp(keyed.width, 0.0001, 1)),
        height: round(clamp(height, 0.0001, 1)),
        rotation: round(clamp(keyed.rotation, -180, 180)),
      }
      delete element.key
      delete element.hint
      if (element.type === 'text') element.text = storable(element.text)
      if (element.type === 'photo') {
        element.photoId = photoIds.get(element.photoId) ?? element.photoId
        if (element.caption) element.caption = storable(element.caption)
        if (element.alt) element.alt = storable(element.alt)
      }
      return element
    }),
  }
}

/**
 * Where something goes if it no longer fits in the longest sheet. Words are drawn from the top of
 * their box, so a text that starts on the sheet stays there and its box is cut: moving it up would
 * put the words over what is above. Whatever was pushed under the sheet comes back whole, at the end.
 */
function bringInside({ type, y, height }: LetterElement): { y: number; height: number } {
  const top = y - height / 2
  if (type !== 'text' || top >= 1) return { y: y > 1 ? 1 - height / 2 : y, height }
  // The centre has to stay on the sheet, so below it there is as much box as above.
  const room = Math.min(1, 2 * (1 - top))
  return height > room ? { y: top + room / 2, height: room } : { y, height }
}

/** Whether it is where bringInside puts what was under the sheet. A text as tall as the sheet also
 * ends there, but it was only cut. */
function isAtTheEnd({ y, height }: LetterElement, { sheetRatio }: Draft): boolean {
  return (
    sheetRatio >= LIMITS.sheetRatio.max && height < 1 && Math.abs(y + height / 2 - 1) < 0.0005
  )
}

/** Half of an emoji, as a cut paste can leave it, would make the database refuse the letter. */
function storable(text: string): string {
  return text.replace(/\0|\p{Surrogate}/gu, '')
}

export function hasContent(element: LetterElement): boolean {
  return element.type !== 'text' || element.text.trim() !== ''
}

export function isEmptyDraft(draft: Draft): boolean {
  return !draft.elements.some(hasContent)
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

export function findElement(draft: Draft, key: string | null): Keyed | undefined {
  return key === null ? undefined : draft.elements.find((element) => element.key === key)
}

/**
 * Changes one element by hand. Whatever the automatic decoration had placed
 * becomes the author's, so trying again no longer moves it.
 */
export function updateElement(
  draft: Draft,
  key: string,
  change: (element: Keyed) => Keyed,
): Draft {
  let changed = false
  const elements = draft.elements.map((element) => {
    if (element.key !== key) return element
    const next = change(element)
    if (next === element) return element
    changed = true
    return ownedByAuthor(next)
  })
  return changed ? { ...draft, elements } : draft
}

function ownedByAuthor(element: Keyed): Keyed {
  if (!('auto' in element)) return element
  const byHand = { ...element }
  delete byHand.auto
  return byHand
}

/**
 * Takes only the decorations from the automatic result. What the author placed
 * stays as it is in the draft, with its keys and the texts still to be filled in.
 */
export function applyDecoration(draft: Draft, decorated: readonly LetterElement[]): Draft {
  const isAutomatic = (element: LetterElement) => 'auto' in element && element.auto === true
  return {
    ...draft,
    elements: [
      ...decorated.filter(isAutomatic).map((element) => ({ ...element, key: newKey() })),
      ...draft.elements.filter((element) => !isAutomatic(element)),
    ],
  }
}

export function addElement(draft: Draft, element: Keyed): Draft {
  if (draft.elements.length >= LIMITS.elements) return draft
  return { ...draft, elements: [...draft.elements, element] }
}

export function removeElement(draft: Draft, key: string): Draft {
  return { ...draft, elements: draft.elements.filter((element) => element.key !== key) }
}

export function duplicateElement(draft: Draft, key: string, copyKey: string): Draft {
  const element = findElement(draft, key)
  if (!element) return draft
  const copy = {
    ...element,
    key: copyKey,
    x: clamp(element.x + 0.06, 0, 1),
    y: clamp(element.y + 0.06 / draft.sheetRatio, 0, 1),
  }
  return addElement(draft, ownedByAuthor(copy))
}

export type Step = 'forward' | 'backward' | 'front' | 'back'

/** The last element is painted on top. */
export function reorderElement(draft: Draft, key: string, step: Step): Draft {
  const from = draft.elements.findIndex((element) => element.key === key)
  if (from === -1) return draft
  const last = draft.elements.length - 1
  const to = { forward: Math.min(from + 1, last), backward: Math.max(from - 1, 0), front: last, back: 0 }[step]
  if (to === from) return draft

  const elements = [...draft.elements]
  elements.splice(to, 0, ...elements.splice(from, 1))
  return { ...draft, elements }
}

/** Changes the length of the sheet without moving or stretching what is on it. */
export function resizeSheet(draft: Draft, ratio: number): Draft {
  const sheetRatio = clamp(ratio, LIMITS.sheetRatio.min, LIMITS.sheetRatio.max)
  if (sheetRatio === draft.sheetRatio) return draft
  const factor = draft.sheetRatio / sheetRatio
  return {
    ...draft,
    sheetRatio,
    elements: draft.elements.map((element) => ({
      ...element,
      y: clamp(element.y * factor, 0, 1),
      height: Math.min(element.height * factor, 1),
    })),
  }
}

/** The shortest sheet that still shows everything on it. */
export function contentRatio(draft: Draft): number {
  const bottoms = draft.elements.map(
    (element) => (element.y + element.height / 2) * draft.sheetRatio + BOTTOM_MARGIN,
  )
  return clamp(Math.max(1, ...bottoms), LIMITS.sheetRatio.min, LIMITS.sheetRatio.max)
}

/**
 * Gives a text the height its words need, in sheet widths. The text keeps its
 * top edge, what is below moves by the same amount, and the sheet grows if it
 * has to. Deleting the words puts everything back where it was, also when they
 * went past the longest sheet: a height cut here would never match the words,
 * and measuring them again would never end.
 */
export function fitText(draft: Draft, key: string, neededHeight: number): Draft {
  const text = findElement(draft, key)
  if (text?.type !== 'text') return draft

  const { sheetRatio } = draft
  const oldHeight = text.height * sheetRatio
  const growth = neededHeight - oldHeight
  if (Math.abs(growth) < 0.0005) return draft

  const top = text.y * sheetRatio - oldHeight / 2
  const oldBottom = top + oldHeight
  // From here on, every measure is in sheet widths.
  const placed = draft.elements.map((element) => {
    if (element.key === key) return { element, y: top + neededHeight / 2, height: neededHeight }
    const height = element.height * sheetRatio
    let y = element.y * sheetRatio
    // In a letter that was saved without fitting, it was under the text.
    if (isAtTheEnd(element, draft) && !isAtTheEnd(text, draft)) y = Math.max(y, oldBottom + height / 2)
    return { element, y: y >= oldBottom ? y + growth : y, height }
  })
  const lowest = Math.max(...placed.map(({ y, height }) => y + height / 2))
  const nextRatio = Math.min(
    Math.max(sheetRatio, lowest + BOTTOM_MARGIN),
    LIMITS.sheetRatio.max,
  )
  return {
    ...draft,
    sheetRatio: nextRatio,
    elements: placed.map(({ element, y, height }) => ({
      ...element,
      y: y / nextRatio,
      height: height / nextRatio,
    })),
  }
}

/** Whether the text no longer fits in the longest sheet. */
export function isOverflowing(draft: Draft): boolean {
  return (
    draft.sheetRatio >= LIMITS.sheetRatio.max &&
    draft.elements.some(
      ({ type, y, height }) =>
        // As tall as the sheet is what toLetter leaves of a text that was taller.
        type === 'text' && (height >= 1 || y + height / 2 > 1.001),
    )
  )
}

/** Stickers belong to a theme, so each one becomes its counterpart in the new theme. */
export function changeTheme(draft: Draft, from: ThemeKit, to: ThemeKit): Draft {
  const known: readonly string[] = from.theme.stickers
  const available: readonly string[] = to.theme.stickers
  return {
    ...draft,
    theme: { id: to.theme.id, version: to.theme.version },
    elements: draft.elements.map((element) => {
      if (element.type !== 'sticker' || available.includes(element.sticker)) return element
      const index = Math.max(known.indexOf(element.sticker), 0) % available.length
      return { ...element, sticker: available[index]! }
    }),
  }
}

export function isText(element: Keyed | undefined): element is Keyed<TextElement> {
  return element?.type === 'text'
}
