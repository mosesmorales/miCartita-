import type { Letter } from '@/shared/contracts'

/** The letter that has not been created in the API yet. */
export const NEW_LETTER = 'new'

export interface Backup {
  readonly letter: Letter
  /** The save this copy started from. Null when the letter was never saved. */
  readonly basedOn: string | null
  /** Photos of the letter that were not uploaded yet. */
  readonly pendingPhotos: readonly string[]
}

/** What was written and has not reached the API, kept on this device until it does. */
export interface DeviceBackup {
  read: (id: string) => Backup | null
  /** False when the device can't keep it, for example without space. */
  write: (id: string, backup: Backup) => boolean
  remove: (id: string) => void
  savePhoto: (photoId: string, photo: Blob) => Promise<void>
  readPhoto: (photoId: string) => Promise<Blob | null>
  removePhoto: (photoId: string) => Promise<void>
}

/**
 * Each account has its own copies: several people may use the same device, and what one of them
 * did not get to save is not for the others.
 */
export function createDeviceBackup(
  owner: string,
  storage: Storage = window.localStorage,
  photos: PhotoShelf = createPhotoShelf(),
): DeviceBackup {
  const prefix = `micartita:draft:${owner}:`
  return {
    read(id) {
      try {
        const saved = storage.getItem(prefix + id)
        return saved === null ? null : (JSON.parse(saved) as Backup)
      } catch {
        return null
      }
    },
    write(id, backup) {
      try {
        storage.setItem(prefix + id, JSON.stringify(backup))
        return true
      } catch {
        return false
      }
    },
    remove(id) {
      try {
        storage.removeItem(prefix + id)
      } catch {
        // Without access to the storage there is nothing to remove either.
      }
    },
    savePhoto: photos.put,
    readPhoto: photos.get,
    removePhoto: photos.delete,
  }
}

export interface PhotoShelf {
  put: (id: string, photo: Blob) => Promise<void>
  get: (id: string) => Promise<Blob | null>
  delete: (id: string) => Promise<void>
}

const STORE = 'photos'

/** localStorage only holds text, so the photos wait in IndexedDB. */
export function createPhotoShelf(): PhotoShelf {
  let database: Promise<IDBDatabase> | undefined

  function open(): Promise<IDBDatabase> {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('micartita', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => {
        database = undefined
        reject(request.error)
      }
    })
    return database
  }

  async function run<T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const transaction = (await open()).transaction(STORE, mode)
    return new Promise((resolve, reject) => {
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  }

  return {
    async put(id, photo) {
      // Safari can lose a Blob kept in IndexedDB; the bytes always survive.
      const bytes = await photo.arrayBuffer()
      await run('readwrite', (store) => store.put({ bytes, type: photo.type }, id))
    },
    async get(id) {
      const saved: { bytes: ArrayBuffer; type: string } | undefined = await run(
        'readonly',
        (store) => store.get(id),
      )
      return saved ? new Blob([saved.bytes], { type: saved.type }) : null
    },
    async delete(id) {
      await run('readwrite', (store) => store.delete(id))
    },
  }
}
