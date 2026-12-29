import { describe, expect, it } from 'vitest'
import { CENTRE } from '../domain/card'
import { cardNumbers } from '../test-helpers'
import { buildScanResult, MIN_CONFIDENCE, type Reading } from './result'

/** Sure readings of a valid card, with overrides for the squares a test cares about. */
function readings(overrides: Record<number, Partial<Reading>> = {}): Reading[] {
  return cardNumbers().map((number, square) => ({
    text: number?.toString() ?? '',
    confidence: 95,
    ...overrides[square],
  }))
}

function scan(overrides: Record<number, Partial<Reading>> = {}) {
  const result = buildScanResult(readings(overrides))
  if (!result.ok) throw new Error('Expected some numbers to be read.')
  return { entries: result.entries, unsure: [...result.unsure].sort((a, b) => a - b) }
}

describe('buildScanResult', () => {
  it('FR6.4 FR7.2 puts every number in its square and marks none when all are sure', () => {
    const { entries, unsure } = scan()
    expect(entries).toEqual(cardNumbers().map((number) => number?.toString() ?? ''))
    expect(unsure).toEqual([])
  })

  it('FR7.1 FR7.2 fills in an unsure number and marks its square', () => {
    const { entries, unsure } = scan({
      3: { confidence: MIN_CONFIDENCE - 1 },
      4: { confidence: MIN_CONFIDENCE },
    })
    expect(entries[3]).toBe('46')
    expect(unsure).toEqual([3])
  })

  it('FR7.1 FR7.2 marks empty, out-of-range and repeated numbers, however sure the reader is', () => {
    // Square 0 is empty, 1 is out of range, and 2 repeats the 32 of square 7.
    const { entries, unsure } = scan({ 0: { text: '' }, 1: { text: '99' }, 2: { text: '32' } })
    expect(entries.slice(0, 3)).toEqual(['', '99', '32'])
    expect(unsure).toEqual([0, 1, 2, 7])
  })

  it('FR6.3 leaves the centre empty and unmarked, whatever was read there', () => {
    const { entries, unsure } = scan({ [CENTRE]: { text: '33', confidence: 10 } })
    expect(entries[CENTRE]).toBe('')
    expect(unsure).toEqual([])
  })

  it('FR6.4 keeps only the digits of what was read', () => {
    expect(scan({ 0: { text: ' 1 1\n' }, 5: { text: '02' } }).entries.slice(0, 6)).toEqual([
      '11',
      '16',
      '31',
      '46',
      '61',
      '2',
    ])
  })

  it('FR6.5 reports a picture without any number as its own outcome', () => {
    const nothing = Array.from({ length: 25 }, () => ({ text: '', confidence: 0 }))
    expect(buildScanResult(nothing)).toEqual({ ok: false })
  })

  it('refuses readings that are not for a whole card', () => {
    expect(() => buildScanResult([])).toThrow(RangeError)
  })
})
