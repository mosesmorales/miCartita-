import { exampleLetters, examplePhotoUrl, type Letter } from '@/shared/contracts'
import { getTheme } from '@/shared/themes'
import type { LetterSource, OpenLetter } from './letters'

/**
 * Made-up letters to look at this page without the API: /c/ejemplo-flores-prensadas and one more
 * for each theme. /c/ejemplo-clave asks for a password, which is "churro".
 */
export const exampleSource: LetterSource = {
  async read(slug) {
    if (slug === 'ejemplo-clave') {
      const { theme } = opened(exampleLetters[0]!)
      return { state: 'locked', theme, hint: 'El nombre del perro que salía en todas las fotos' }
    }
    const letter = exampleLetters.find(({ theme }) => slug === `ejemplo-${theme.id}`)
    return letter ? opened(letter) : { state: 'missing' }
  },

  async unlock(_slug, password) {
    return password.trim() === 'churro' ? opened(exampleLetters[0]!) : { state: 'wrong' }
  },
}

function opened(letter: Letter): OpenLetter {
  return {
    state: 'open',
    letter,
    theme: getTheme(letter.theme.id, letter.theme.version),
    photoUrl: examplePhotoUrl,
  }
}
