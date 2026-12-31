import type { SaveState } from '../saving/autosave'
import type { StorageErrorKind } from '../storage/errors'

/** Short enough for the top bar of a phone. */
export function saveLabel(state: SaveState): string {
  switch (state.status) {
    case 'saved':
      return 'Guardada'
    case 'pending':
    case 'saving':
      return 'Guardando…'
    case 'failed':
      return state.error.kind === 'offline' ? 'Sin conexión' : 'Sin guardar'
  }
}

/** What is going on and what to do about it, when a save fails. */
export function saveProblem(kind: StorageErrorKind, keptOnDevice: boolean): string {
  const safe = keptOnDevice
    ? 'Tus cambios están en este dispositivo'
    : 'No cierres esta página: tus cambios solo están aquí'
  switch (kind) {
    case 'offline':
      return `${safe} y se guardarán solos cuando vuelva la conexión.`
    case 'unavailable':
      return `El servidor no respondió. ${safe} y volveremos a intentarlo.`
    case 'signed-out':
      return `Tu sesión se cerró. ${safe}; entra de nuevo para guardarlos.`
    case 'not-found':
      return `Esta carta ya no existe. ${safe}.`
    case 'full':
      return `Ya no hay espacio para otra carta o foto. ${safe}; si agregaste una foto, quítala para seguir guardando.`
    case 'too-long':
      return `Esta carta ya es demasiado larga. ${safe}; acórtala o repártela en dos cartas.`
    default:
      return `El servidor no aceptó el último cambio. ${safe}; deshaz ese cambio e intenta de nuevo.`
  }
}

export function openProblem(kind: StorageErrorKind): { title: string; help: string } {
  switch (kind) {
    case 'offline':
      return { title: 'No hay conexión', help: 'Revisa tu internet e intenta de nuevo.' }
    case 'signed-out':
      return { title: 'Entra para escribir', help: 'Las cartas se guardan en tu cuenta.' }
    case 'not-found':
      return { title: 'No encontramos esta carta', help: 'Revisa que el enlace esté completo.' }
    default:
      return { title: 'No pudimos abrir la carta', help: 'Intenta de nuevo en un momento.' }
  }
}

export function reopenProblem(kind: StorageErrorKind): string {
  switch (kind) {
    case 'offline':
      return 'No hay conexión. Revisa tu internet e intenta de nuevo.'
    case 'signed-out':
      return 'Tu sesión se cerró. Entra de nuevo e inténtalo otra vez.'
    default:
      return 'No pudimos abrirla para editar. Intenta de nuevo en un momento.'
  }
}

export function publishProblem(kind: StorageErrorKind): string {
  switch (kind) {
    case 'offline':
      return 'No hay conexión, así que la carta no se publicó. Tu texto sigue aquí.'
    case 'signed-out':
      return 'Tu sesión se cerró, así que la carta no se publicó. Entra de nuevo e inténtalo otra vez.'
    case 'too-long':
      return 'Esta carta es demasiado larga, así que no se publicó. Acórtala o repártela en dos cartas.'
    case 'rejected':
      return 'El servidor no aceptó la carta, así que no se publicó. Revisa la clave y el contenido.'
    default:
      return 'La carta no se publicó. Intenta de nuevo en un momento.'
  }
}
