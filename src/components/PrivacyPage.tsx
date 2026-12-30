import { useEffect, useRef } from 'react'
import type { ConsentChoice } from '../analytics/consent'
import { useLanguage } from '../i18n/LanguageProvider'

export interface PrivacyPageProps {
  /** The current choice, or `null` when the person has not chosen yet. */
  choice: ConsentChoice | null
  onChoose: (choice: ConsentChoice) => void
  onBack: () => void
}

export function PrivacyPage({ choice, onChoose, onBack }: PrivacyPageProps) {
  const { t } = useLanguage()
  const texts = t.privacyPage
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => titleRef.current?.focus(), [])

  return (
    <section
      className="panel privacy"
      aria-labelledby="privacy-page-title"
      data-testid="privacy-page"
    >
      <h2 ref={titleRef} tabIndex={-1} id="privacy-page-title">
        {t.privacy}
      </h2>
      <p>{texts.intro}</p>

      <h3>{texts.yourChoice}</h3>
      <p role="status" className="message check" data-testid="privacy-page-choice">
        {texts[choice ?? 'notChosen']}
      </p>
      <div className="button-row">
        <button
          type="button"
          onClick={() => onChoose('refused')}
          data-testid="privacy-page-refuse-button"
        >
          {t.refuse}
        </button>
        <button
          type="button"
          onClick={() => onChoose('accepted')}
          data-testid="privacy-page-accept-button"
        >
          {t.accept}
        </button>
      </div>
      <p>{texts.changeAnyTime}</p>

      <h3>{texts.counted}</h3>
      <ul>
        <li>{texts.countedOpening}</li>
        <li>{texts.countedCard}</li>
        <li>{texts.countedMatch}</li>
        <li>{texts.countedBingo}</li>
      </ul>
      <p>{texts.visitDetails}</p>

      <h3>{texts.neverSent}</h3>
      <p>{texts.neverSentDetails}</p>

      <h3>{texts.cookies}</h3>
      <p>{texts.cookiesKept}</p>
      <ul>
        <li>
          <strong>_ga</strong> {texts.browserCookie}
        </li>
        <li>
          <strong>_ga_</strong> {texts.visitCookie}
        </li>
      </ul>
      <p>{texts.cookiesDeleted}</p>
      <a
        className="link"
        href="https://policies.google.com/technologies/partner-sites"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="privacy-page-google-link"
      >
        {texts.googleLink}
      </a>

      <button type="button" onClick={onBack} data-testid="privacy-page-back-button">
        {texts.back}
      </button>
    </section>
  )
}
