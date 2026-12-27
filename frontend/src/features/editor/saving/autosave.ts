import { toStorageError, type StorageError } from '../storage/errors'

export type SaveState =
  | { readonly status: 'saved' }
  | { readonly status: 'pending' }
  | { readonly status: 'saving' }
  /** The last attempt failed. Temporary failures retry on their own. */
  | { readonly status: 'failed'; readonly error: StorageError }

export interface AutosaveOptions<T> {
  save: (value: T) => Promise<void>
  onState: (state: SaveState) => void
  delayMs?: number
  retryDelaysMs?: readonly number[]
}

export interface Autosave<T> {
  /** Saves this value once the author pauses. */
  schedule: (value: T) => void
  /** Saves everything pending now. Rejects with a StorageError if it can't. */
  flush: () => Promise<void>
  /** Tries again right away, for example when the connection comes back. */
  retry: () => void
  /** Forgets what is pending: the next value to save is the next one scheduled. */
  discard: () => void
  dispose: () => void
}

/**
 * Sends one save at a time and always finishes on the latest value, so a slow
 * request can never overwrite a newer one.
 */
export function createAutosave<T>(options: AutosaveOptions<T>): Autosave<T> {
  const { save, onState, delayMs = 1500, retryDelaysMs = [2000, 5000, 15000, 30000] } = options

  let latest: { readonly value: T } | null = null
  let revision = 0
  let savedRevision = 0
  let failures = 0
  let inFlight: Promise<void> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  const isDirty = () => savedRevision < revision

  function report(state: SaveState) {
    if (!disposed) onState(state)
  }

  function saveIn(ms: number) {
    clearTimeout(timer)
    if (disposed) return
    // The failure is already reported through onState.
    timer = setTimeout(() => void saveOnce().catch(() => undefined), ms)
  }

  async function send(): Promise<void> {
    clearTimeout(timer)
    if (latest === null || !isDirty()) return

    const target = revision
    report({ status: 'saving' })
    try {
      await save(latest.value)
    } catch (cause) {
      const error = toStorageError(cause)
      report({ status: 'failed', error })
      if (error.isTemporary) {
        saveIn(retryDelaysMs[Math.min(failures, retryDelaysMs.length - 1)] ?? delayMs)
        failures += 1
      } else {
        // No retry is waiting, so it is up to the next change, or to one that came meanwhile.
        failures = 0
        if (revision > target) saveIn(delayMs)
      }
      throw error
    }

    savedRevision = Math.max(savedRevision, target)
    failures = 0
    if (isDirty()) {
      report({ status: 'pending' })
      saveIn(delayMs)
    } else {
      report({ status: 'saved' })
    }
  }

  function saveOnce(): Promise<void> {
    inFlight ??= send().finally(() => {
      inFlight = null
    })
    return inFlight
  }

  return {
    schedule(value) {
      latest = { value }
      revision += 1
      if (inFlight !== null) return
      // While offline, keep showing it: the retry timer picks up the new value.
      if (failures > 0) return
      report({ status: 'pending' })
      saveIn(delayMs)
    },
    async flush() {
      while (isDirty() && !disposed) await saveOnce()
    },
    retry() {
      if (isDirty()) saveIn(0)
    },
    discard() {
      clearTimeout(timer)
      latest = null
      savedRevision = revision
      failures = 0
    },
    dispose() {
      disposed = true
      clearTimeout(timer)
    },
  }
}
