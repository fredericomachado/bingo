export const LANGUAGE_KEY = 'bingo-cards:language:v1'

export type Language = 'en' | 'pt-BR' | 'es' | 'fr'

/** Each language with its name in that language, in the order of the menu. */
export const LANGUAGES: readonly { code: Language; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'pt-BR', name: 'Português' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
]

function findLanguage(isWanted: (code: Language) => boolean): Language | null {
  return LANGUAGES.find(({ code }) => isWanted(code))?.code ?? null
}

/** Gives the part of a language tag before the region, such as "pt" for "pt-BR". */
function mainLanguage(tag: string): string {
  return tag.split('-')[0].toLowerCase()
}

/** Picks the first preferred language the app has, from any region, otherwise English. */
export function pickLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const match = findLanguage((code) => mainLanguage(code) === mainLanguage(tag))
    if (match) return match
  }
  return 'en'
}

/** Gives the language chosen in the menu, or `null` when there is none that can be used. */
export function loadLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    return findLanguage((code) => code === saved)
  } catch (error) {
    console.error('Bingo Cards could not open the saved language.', error)
    return null
  }
}

/** Saves the choice. When that fails, it holds until the app is closed. */
export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  } catch (error) {
    console.error('Bingo Cards could not save the language.', error)
  }
}

/** The language to open the app in: the chosen one, or else the phone's. */
export function startLanguage(preferred: readonly string[] = navigator.languages): Language {
  return loadLanguage() ?? pickLanguage(preferred)
}
