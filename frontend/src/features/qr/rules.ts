/**
 * The rules that keep a decorated QR readable, from "Un QR bonito que sí escanea" in plan.md.
 * Every check throws a QrRuleError whose message is ready to be shown to people.
 */

export const QUIET_MODULES = 4
export const MIN_CONTRAST = 4.5
export const MAX_CENTER_SIZE = 0.3
export const MIN_PRINT_MM = 30
/** What a dot of the example link of plan.md (37 × 37) measures when the QR is printed at 3 cm. */
export const MIN_DOT_MM = 0.8

export class QrRuleError extends Error {
  override name = 'QrRuleError'
}

export interface QrColors {
  dots: string
  background: string
}

export function checkColors({ dots, background }: QrColors): void {
  if (luminance(dots) >= luminance(background)) {
    throw new QrRuleError(
      `El QR debe ser oscuro sobre fondo claro, y aquí es ${dots} sobre ${background}. ` +
        'Si el papel del tema es oscuro, ponle una etiqueta clara.',
    )
  }
  const ratio = contrast(dots, background)
  if (ratio < MIN_CONTRAST) {
    throw new QrRuleError(
      `El color ${dots} sobre ${background} tiene un contraste de ${floor(ratio)}:1. ` +
        `El QR necesita ${MIN_CONTRAST}:1 o más.`,
    )
  }
}

export function checkErrorCorrection(level: string | undefined): void {
  if (level !== 'H') {
    throw new QrRuleError(
      `El QR usa corrección de errores ${level ?? 'sin definir'}. Debe ser H, porque el sticker del centro tapa puntos.`,
    )
  }
}

export function checkCenterSize(size: number): void {
  if (size > MAX_CENTER_SIZE) {
    throw new QrRuleError(
      `El sticker del centro mide ${size}. Debe medir ${MAX_CENTER_SIZE} o menos para no tapar demasiados puntos.`,
    )
  }
}

export function checkQuietZone(modules: number): void {
  if (modules < QUIET_MODULES) {
    throw new QrRuleError(
      `El margen limpio del QR es de ${floor(modules)} módulos. Debe ser de ${QUIET_MODULES} o más.`,
    )
  }
}

/** `codeMm` is the side of the code alone, without its margin or its frame. */
export function checkPrintSize(codeMm: number, modules: number): void {
  if (codeMm < MIN_PRINT_MM) {
    throw new QrRuleError(
      `El QR impreso mediría ${floor(codeMm / 10)} cm por lado. Debe medir ${MIN_PRINT_MM / 10} cm o más.`,
    )
  }
  if (codeMm / modules < MIN_DOT_MM) {
    throw new QrRuleError(
      'El enlace es demasiado largo: el QR sale tan denso que costaría leerlo impreso.',
    )
  }
}

/** Contrast ratio as WCAG 2 defines it. */
export function contrast(one: string, other: string): number {
  const a = luminance(one)
  const b = luminance(other)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function luminance(color: string): number {
  const channel = (start: number) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Rounds down, so that 4.46 never reads as the 4.5 that it does not reach. */
function floor(value: number): number {
  return Math.floor(value * 10) / 10
}
