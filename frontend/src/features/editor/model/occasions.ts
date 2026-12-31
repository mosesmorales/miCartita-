/** What a letter is for, so that nobody has to look through every paper. A paper can have several. */
const OCCASIONS = {
  Amor: ['flores-prensadas', 'noche-estrellada', 'sakura', 'si-acepto', 'vino-rosas'],
  Fiestas: ['nubes', 'papel-picado', 'retro', 'si-acepto', 'tutti-frutti'],
  Navidad: ['navidad-dulce', 'nochebuena', 'pino-nevado'],
  México: ['nochebuena', 'ofrenda', 'papel-picado', 'talavera'],
  Naturaleza: ['flores-prensadas', 'jardin', 'mar', 'otono', 'sakura'],
  Diario: ['hora-del-cafe', 'papel-kraft', 'pasaporte', 'patitas', 'tutti-frutti'],
} as const satisfies Record<string, readonly string[]>

export type Occasion = keyof typeof OCCASIONS

export const occasions = Object.keys(OCCASIONS) as Occasion[]

/** Without an occasion, every paper fits. */
export function fitsOccasion(themeId: string, occasion: Occasion | null): boolean {
  return !occasion || (OCCASIONS[occasion] as readonly string[]).includes(themeId)
}
