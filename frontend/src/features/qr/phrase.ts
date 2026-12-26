import type { QrLayout } from './layout'

export const MAX_PHRASE_LENGTH = 40

/** Lengths in modules of the QR. */
export interface PhraseLayout {
  lines: { text: string; /** Of its baseline. */ y: number }[]
  /** Center of the lines. */
  x: number
  fontSize: number
}

/** The largest lettering of one line, and of each of two. A line is as tall as its font size. */
const LARGEST = [6.4, 4.5] as const

/**
 * Fits the phrase under the QR in one line or in two, whichever leaves it larger.
 * `measure` says how wide a text is when the font size is 1.
 */
export function layoutPhrase(
  phrase: string,
  { clean, phraseRoom }: QrLayout,
  measure: (text: string) => number,
): PhraseLayout {
  const widest = clean - 4
  const [best] = splits(phrase.trim().split(/\s+/))
    .map((lines) => {
      const longest = Math.max(...lines.map(measure))
      return { lines, longest, fontSize: Math.min(LARGEST[lines.length - 1]!, widest / longest) }
    })
    // If two cuts allow the same size, the one with the most even lines looks better.
    .sort((a, b) => b.fontSize - a.fontSize || a.longest - b.longest)
  const { lines, fontSize } = best!

  // The middle of the small letters sits about 0.3 of the font size above the baseline.
  const middle = clean + phraseRoom / 2 + 1.2 + fontSize * 0.3
  return {
    lines: lines.map((text, i) => ({ text, y: middle + (i - (lines.length - 1) / 2) * fontSize })),
    x: clean / 2,
    fontSize,
  }
}

/** The phrase in one line, and in two cut at every space. */
function splits(words: string[]): string[][] {
  return words.map((_, cut) =>
    [words.slice(0, cut), words.slice(cut)].filter((line) => line.length).map((line) => line.join(' ')),
  )
}
