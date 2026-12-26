import { onScopeDispose, shallowRef, watch } from 'vue'
import type { ThemeKit } from '@/shared/themes'
import type { FinishedQr } from './make-qr'
import { QrRuleError } from './rules'

export interface QrRequest {
  kit: ThemeKit
  url: string
  /** Turns the QR into the card. */
  phrase: string
}

export interface QrState {
  /** The last one that could be read. It stays while the next one is drawn. */
  qr: FinishedQr | null
  imageUrl: string
  drawing: boolean
  error: string
}

/** Keeps a QR up to date with what `request` returns. */
export function useQr(request: () => QrRequest) {
  const state = shallowRef<QrState>({ qr: null, imageUrl: '', drawing: true, error: '' })

  watch(
    request,
    async ({ kit, url, phrase }, _, onCleanup) => {
      let stale = false
      onCleanup(() => (stale = true))
      state.value = { ...state.value, drawing: true, error: '' }

      const next = await draw(kit, url, phrase)
      if (stale) return
      URL.revokeObjectURL(state.value.imageUrl)
      state.value = {
        ...next,
        imageUrl: next.qr ? URL.createObjectURL(next.qr.png) : '',
        drawing: false,
      }
    },
    { immediate: true },
  )
  onScopeDispose(() => URL.revokeObjectURL(state.value.imageUrl))

  return state
}

async function draw(kit: ThemeKit, url: string, phrase: string): Promise<Pick<QrState, 'qr' | 'error'>> {
  try {
    // Drawing and reading weigh more than a whole page, so they load only when there is a QR.
    const { makeQr } = await import('./make-qr')
    return { qr: await makeQr(kit, url, phrase), error: '' }
  } catch (error) {
    return {
      qr: null,
      error:
        error instanceof QrRuleError
          ? error.message
          : 'No se pudo dibujar el QR. Revisa tu conexión y vuelve a cargar la página.',
    }
  }
}
