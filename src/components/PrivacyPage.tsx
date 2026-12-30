import { useEffect, useRef } from 'react'
import type { ConsentChoice } from '../analytics/consent'

export interface PrivacyPageProps {
  /** The current choice, or `null` when the person has not chosen yet. */
  choice: ConsentChoice | null
  onChoose: (choice: ConsentChoice) => void
  onBack: () => void
}

function describeChoice(choice: ConsentChoice | null): string {
  switch (choice) {
    case 'accepted':
      return 'You accepted. Visits and the features you use are counted.'
    case 'refused':
      return 'You refused. Nothing is counted, and the analytics cookies are deleted.'
    case null:
      return 'You have not chosen yet. Nothing is counted.'
  }
}

export function PrivacyPage({ choice, onChoose, onBack }: PrivacyPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => titleRef.current?.focus(), [])

  return (
    <section
      className="panel privacy"
      aria-labelledby="privacy-page-title"
      data-testid="privacy-page"
    >
      <h2 ref={titleRef} tabIndex={-1} id="privacy-page-title">
        Privacy
      </h2>
      <p>
        If you accept, this app uses Google Analytics to count how often it is opened and which
        features are used. Until then, nothing is sent to Google.
      </p>

      <h3>Your choice</h3>
      <p role="status" className="message check" data-testid="privacy-page-choice">
        {describeChoice(choice)}
      </p>
      <div className="button-row">
        <button
          type="button"
          onClick={() => onChoose('refused')}
          data-testid="privacy-page-refuse-button"
        >
          Refuse
        </button>
        <button
          type="button"
          onClick={() => onChoose('accepted')}
          data-testid="privacy-page-accept-button"
        >
          Accept
        </button>
      </div>
      <p>
        You can change your choice here at any time. The choice and its date are saved in this
        browser only.
      </p>

      <h3>What is counted</h3>
      <ul>
        <li>Opening the app</li>
        <li>Adding a card, by typing or by scanning</li>
        <li>Starting a match</li>
        <li>Getting a BINGO</li>
      </ul>
      <p>
        Google Analytics also receives general details of the visit, such as the kind of phone and
        browser, the approximate location and the page you came from. Google's advertising features
        are off.
      </p>

      <h3>What never leaves your phone</h3>
      <p>Your cards, the drawn numbers and the pictures you take are never sent to anyone.</p>

      <h3>Cookies</h3>
      <p>If you accept, Google Analytics keeps two cookies in this browser for up to 1 year:</p>
      <ul>
        <li>
          <strong>_ga</strong> tells one browser from another
        </li>
        <li>
          <strong>_ga_</strong> followed by this app's ID keeps track of the current visit
        </li>
      </ul>
      <p>If you refuse later, both are deleted.</p>
      <a
        className="link"
        href="https://policies.google.com/technologies/partner-sites"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="privacy-page-google-link"
      >
        How Google uses this data (opens in a new tab)
      </a>

      <button type="button" onClick={onBack} data-testid="privacy-page-back-button">
        Back
      </button>
    </section>
  )
}
