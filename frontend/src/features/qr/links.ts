import { QrRuleError } from './rules'

/** A link of the public site. The address of the current page never matters, only the production one. */
export function publicUrl(path: string): string {
  return productionOrigin() + path
}

/** What the QR of a published letter opens. */
export function letterUrl(slug: string): string {
  return publicUrl(`/c/${encodeURIComponent(slug)}`)
}

export function checkLink(url: string): void {
  const origin = productionOrigin()
  if (!url.startsWith(`${origin}/`)) {
    throw new QrRuleError(`El QR solo puede llevar enlaces de ${origin}.`)
  }
}

function productionOrigin(): string {
  const address = import.meta.env.VITE_PUBLIC_BASE_URL
  if (!address) throw new QrRuleError('Falta la dirección de producción en VITE_PUBLIC_BASE_URL.')

  if (!/^https:\/\/[^/\s]+$/.test(address)) {
    throw new QrRuleError(
      `VITE_PUBLIC_BASE_URL debe ser como https://micartita.vercel.app, sin diagonal al final, y es ${address}.`,
    )
  }
  if (isPreview(address)) {
    throw new QrRuleError(
      `VITE_PUBLIC_BASE_URL apunta a una vista previa (${address}). El QR debe llevar la dirección de producción.`,
    )
  }
  return address
}

/** Vercel names them <project>-git-<branch>-<team> and <project>-<9 characters>-<team>. */
function isPreview(address: string): boolean {
  return /-(git-.+|[a-z0-9]{9})-[^.]+\.vercel\.app$/.test(address)
}
