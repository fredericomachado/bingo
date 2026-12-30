import type { ConsentChoice } from '../analytics/consent'
import { useLanguage } from '../i18n/LanguageProvider'

export interface ConsentBannerProps {
  onChoose: (choice: ConsentChoice) => void
  onShowPrivacy: () => void
}

/** "Refuse" and "Accept" look the same on purpose: neither may be easier to pick. */
export function ConsentBanner({ onChoose, onShowPrivacy }: ConsentBannerProps) {
  const { t } = useLanguage()

  return (
    <section className="panel" aria-label={t.consentBanner.title} data-testid="consent-banner">
      <p>{t.consentBanner.question}</p>
      <button
        id="consent-banner-privacy"
        type="button"
        className="link"
        onClick={onShowPrivacy}
        data-testid="consent-banner-privacy-button"
      >
        {t.privacy}
      </button>
      <div className="button-row">
        <button
          type="button"
          onClick={() => onChoose('refused')}
          data-testid="consent-banner-refuse-button"
        >
          {t.refuse}
        </button>
        <button
          type="button"
          onClick={() => onChoose('accepted')}
          data-testid="consent-banner-accept-button"
        >
          {t.accept}
        </button>
      </div>
    </section>
  )
}
