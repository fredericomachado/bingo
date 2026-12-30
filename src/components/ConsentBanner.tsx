import type { ConsentChoice } from '../analytics/consent'

export interface ConsentBannerProps {
  onChoose: (choice: ConsentChoice) => void
  onShowPrivacy: () => void
}

/** "Refuse" and "Accept" look the same on purpose: neither may be easier to pick. */
export function ConsentBanner({ onChoose, onShowPrivacy }: ConsentBannerProps) {
  return (
    <section className="panel" aria-label="Counting visits" data-testid="consent-banner">
      <p>
        May Google Analytics count visits and the features you use, with cookies? The app works the
        same if you refuse.
      </p>
      <button
        id="consent-banner-privacy"
        type="button"
        className="link"
        onClick={onShowPrivacy}
        data-testid="consent-banner-privacy-button"
      >
        Privacy
      </button>
      <div className="button-row">
        <button
          type="button"
          onClick={() => onChoose('refused')}
          data-testid="consent-banner-refuse-button"
        >
          Refuse
        </button>
        <button
          type="button"
          onClick={() => onChoose('accepted')}
          data-testid="consent-banner-accept-button"
        >
          Accept
        </button>
      </div>
    </section>
  )
}
