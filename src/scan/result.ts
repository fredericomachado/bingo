import { CENTRE, checkCard, parseWholeNumber, SQUARE_COUNT } from '../domain/card'

/** What the reader made of one square. A blank or unreadable one has no text. */
export interface Reading {
  text: string
  /** How sure the reader is, from 0 to 100. */
  confidence: number
}

export type ScanResult =
  | {
      ok: true
      /** The text for each of the editor's 25 squares; empty where nothing was read. */
      entries: string[]
      /** The squares the person should check. */
      unsure: ReadonlySet<number>
    }
  | { ok: false }

/**
 * Below this, the reader is taken to be unsure. On 420 generated cards in seven
 * typefaces, tilted, blurred and unevenly lit, this marked 84 of the 10,018 right
 * numbers. Of the 62 wrong ones, it and the card rules left 2 without a mark.
 */
export const MIN_CONFIDENCE = 80

/** Turns the readings of a card's 25 squares into entries for the editor. */
export function buildScanResult(readings: readonly Reading[]): ScanResult {
  if (readings.length !== SQUARE_COUNT) {
    throw new RangeError(`A card has ${SQUARE_COUNT} squares, but ${readings.length} were read.`)
  }

  const entries = readings.map(({ text }, square) => {
    const digits = text.replace(/\D/g, '')
    return square === CENTRE || digits === '' ? '' : String(Number(digits))
  })
  if (entries.every((entry) => entry === '')) return { ok: false }

  const unsure = new Set<number>()
  readings.forEach(({ confidence }, square) => {
    if (square !== CENTRE && confidence < MIN_CONFIDENCE) unsure.add(square)
  })
  // The card rules find the empty, out-of-range and repeated numbers.
  const check = checkCard(entries.map(parseWholeNumber))
  if (!check.ok) check.errors.forEach(({ square }) => unsure.add(square))
  return { ok: true, entries, unsure }
}
