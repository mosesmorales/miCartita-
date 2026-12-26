/** Undo and redo over immutable snapshots. */
export interface History<T> {
  readonly past: readonly T[]
  readonly present: T
  readonly future: readonly T[]
  /** Identifies the last change, so a burst of the same kind undoes in one step. */
  readonly mergeKey: string | null
  readonly changedAt: number
}

export interface CommitOptions {
  /** Consecutive commits with the same key, close in time, become one undo step. */
  mergeKey?: string
  now?: number
}

const MERGE_WINDOW_MS = 1000
const MAX_STEPS = 100

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], mergeKey: null, changedAt: 0 }
}

export function commit<T>(history: History<T>, next: T, options: CommitOptions = {}): History<T> {
  if (next === history.present) return history

  const { mergeKey = null, now = Date.now() } = options
  const merges =
    mergeKey !== null &&
    mergeKey === history.mergeKey &&
    now - history.changedAt <= MERGE_WINDOW_MS

  return {
    past: merges ? history.past : [...history.past, history.present].slice(-MAX_STEPS),
    present: next,
    future: [],
    mergeKey,
    changedAt: now,
  }
}

export function undo<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1)
  if (previous === undefined) return history
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    mergeKey: null,
    changedAt: 0,
  }
}

export function redo<T>(history: History<T>): History<T> {
  const [next, ...future] = history.future
  if (next === undefined) return history
  return {
    past: [...history.past, history.present],
    present: next,
    future,
    mergeKey: null,
    changedAt: 0,
  }
}

/** Completes the last change, such as the height of a text, without a step of its own. */
export function amend<T>(history: History<T>, next: T): History<T> {
  return next === history.present ? history : { ...history, present: next }
}
