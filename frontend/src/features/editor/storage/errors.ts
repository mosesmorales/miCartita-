export type StorageErrorKind =
  /** No connection, or the request never got an answer. */
  | 'offline'
  /** The server failed; trying again later may work. */
  | 'unavailable'
  /** The session is missing or has expired. */
  | 'signed-out'
  /** The letter changed somewhere else since it was loaded. */
  | 'conflict'
  /** The letter is already published, so it can't change. */
  | 'published'
  | 'not-found'
  /** The account has no room for one more letter or photo. */
  | 'full'
  /** The letter takes more than the API accepts. */
  | 'too-long'
  /** The server understood the request and refused it. */
  | 'rejected'

/** Never put letter text, passwords or photos in the message: it can reach a log. */
export class StorageError extends Error {
  readonly kind: StorageErrorKind

  constructor(kind: StorageErrorKind, options?: ErrorOptions) {
    super(`Letter storage failed: ${kind}`, options)
    this.name = 'StorageError'
    this.kind = kind
  }

  /** Whether the same request can succeed later without the author doing anything. */
  get isTemporary(): boolean {
    return this.kind === 'offline' || this.kind === 'unavailable'
  }
}

export function toStorageError(error: unknown): StorageError {
  return error instanceof StorageError ? error : new StorageError('unavailable', { cause: error })
}
