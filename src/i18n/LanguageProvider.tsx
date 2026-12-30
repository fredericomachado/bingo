import { createContext, type ReactNode, useContext, useLayoutEffect, useState } from 'react'
import { type Language, saveLanguage, startLanguage } from './language'
import { MESSAGES, type Messages } from './messages'

export interface LanguageValue {
  language: Language
  /** The texts in this language. */
  t: Messages
  /** Changes the language now, and remembers it for the next time. */
  chooseLanguage: (language: Language) => void
}

const LanguageContext = createContext<LanguageValue>({
  language: 'en',
  t: MESSAGES.en,
  chooseLanguage: () => {},
})

export function useLanguage(): LanguageValue {
  return useContext(LanguageContext)
}

export interface LanguageProviderProps {
  children: ReactNode
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguage] = useState(() => startLanguage())
  const t = MESSAGES[language]

  // A layout effect runs before the first screen is shown, and before the app's own
  // effects can start Google Analytics, which reads the page title.
  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.title = t.appTitle
  }, [language, t])

  function chooseLanguage(next: Language) {
    saveLanguage(next)
    setLanguage(next)
  }

  return <LanguageContext value={{ language, t, chooseLanguage }}>{children}</LanguageContext>
}
