import type { Letter } from '@/shared/contracts'
import type { DeviceBackup } from './device-backup'

export interface LetterSummary {
  readonly id: string
  readonly status: 'draft' | 'published'
  readonly theme: Letter['theme']
  /** First words of the letter, to tell one from another. */
  readonly excerpt: string
  readonly updatedAt: string
}

export interface StoredLetter {
  readonly id: string
  readonly status: 'draft' | 'published'
  readonly letter: Letter
  /** Changes with every save, so it tells whether someone else saved in between. */
  readonly updatedAt: string
  /** Address to read it. Null until it is published. */
  readonly url: string | null
}

export interface PublishOptions {
  /** Without a password, anyone with the link can read the letter. */
  readonly password?: string
  readonly hint?: string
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
  publish: (id: string, options: PublishOptions) => Promise<PublishedLetter>
  /** Resolves to the id that the letter uses for the photo. */
  uploadPhoto: (letterId: string, photo: Blob) => Promise<string>
  photoUrl: (letterId: string, photoId: string) => string | undefined
  /** Copy on this device, for when the connection fails. The test mode has none. */
  readonly backup?: DeviceBackup
}
