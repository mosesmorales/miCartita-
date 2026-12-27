import type { Letter } from '@/shared/contracts'
import type { DeviceBackup } from './device-backup'

export interface LetterSummary {
  readonly id: string
  readonly status: 'draft' | 'published'
  readonly theme: Letter['theme']
  /** First words of the letter, to tell one from another. */
  readonly excerpt: string
  readonly updatedAt: string
  /** A draft has one too if it was published before. It opens nothing until it is again. */
  readonly slug: string | null
}

export interface StoredLetter {
  readonly id: string
  readonly status: 'draft' | 'published'
  readonly letter: Letter
  /** Changes with every save, so it tells whether someone else saved in between. */
  readonly updatedAt: string
  /** Address to read it. Null until it is published for the first time. */
  readonly url: string | null
  readonly hasPassword: boolean
}

export interface PublishOptions {
  /** Without a password, anyone with the link can read the letter. */
  readonly password?: string
  readonly hint?: string
  /** Without this, a letter that already had a password keeps it. */
  readonly removePassword?: boolean
}

export interface PublishedLetter {
  readonly slug: string
  /** Complete address that goes inside the QR. */
  readonly url: string
}

/**
 * Where the editor keeps letters. Every method rejects with a StorageError.
 * The editor receives one of these and never knows which one it is.
 */
export interface LetterStorage {
  /** False in the test mode: the editor never says that something was saved. */
  readonly persistent: boolean
  create: (letter: Letter) => Promise<StoredLetter>
  load: (id: string) => Promise<StoredLetter>
  save: (id: string, letter: Letter) => Promise<StoredLetter>
  /** A letter that was published before comes back to the same address. */
  publish: (id: string, options: PublishOptions) => Promise<PublishedLetter>
  /** Back to draft. Nobody else can read it until it is published again. */
  reopen: (id: string) => Promise<void>
  /** Resolves to the id that the letter uses for the photo. */
  uploadPhoto: (letterId: string, photo: Blob) => Promise<string>
  photoUrl: (letterId: string, photoId: string) => string | undefined
  /** Copy on this device, for when the connection fails. The test mode has none. */
  readonly backup?: DeviceBackup
}
