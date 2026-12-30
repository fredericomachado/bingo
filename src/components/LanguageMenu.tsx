import { type Language, LANGUAGES } from '../i18n/language'
import { useLanguage } from '../i18n/LanguageProvider'

/** Names each language in itself, so people find theirs whatever the app is showing. */
export function LanguageMenu() {
  const { language, t, chooseLanguage } = useLanguage()

  return (
    <div className="language-menu">
      <label htmlFor="language-menu-select">{t.language}</label>
      <select
        id="language-menu-select"
        value={language}
        onChange={(event) => chooseLanguage(event.target.value as Language)}
        data-testid="language-menu-select"
      >
        {LANGUAGES.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}
