export const CONSENT_KEY = 'bingo-cards:analytics:v1'

export type ConsentChoice = 'accepted' | 'refused'

export interface Consent {
  choice: ConsentChoice
  /** ISO date and time. */
  chosenAt: string
}

/** Reads saved text. Anything unexpected gives `null`, so the person is asked again. */
function readConsent(text: string): Consent | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  const { choice, chosenAt }: Record<string, unknown> = Object(value)
  if (choice !== 'accepted' && choice !== 'refused') return null
  if (typeof chosenAt !== 'string' || Number.isNaN(Date.parse(chosenAt))) return null
  return { choice, chosenAt }
}

/** Gives the saved choice, or `null` when the person has not chosen yet. */
export function loadConsent(): Consent | null {
  try {
    const text = localStorage.getItem(CONSENT_KEY)
    return text === null ? null : readConsent(text)
  } catch (error) {
    console.error('Bingo Cards could not open the saved choice about counting visits.', error)
    return null
  }
}

/** Saves the choice with the current date. When that fails, the person is asked again next time. */
export function saveConsent(choice: ConsentChoice) {
  const consent: Consent = { choice, chosenAt: new Date().toISOString() }
  try {
    // Removed first, so a refusal that cannot be saved never leaves an older "accepted" behind.
    localStorage.removeItem(CONSENT_KEY)
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent))
  } catch (error) {
    console.error('Bingo Cards could not save the choice about counting visits.', error)
  }
}
