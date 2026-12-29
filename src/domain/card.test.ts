import { describe, expect, it } from 'vitest'
import { cardNumbers } from '../test-helpers'
import { CENTRE, checkCard, parseWholeNumber } from './card'

describe('card rules', () => {
  it('FR1.2 accepts 24 valid numbers around a free centre', () => {
    const numbers = cardNumbers()

    expect(checkCard(numbers)).toEqual({ ok: true, numbers })
    expect(numbers.filter((number) => number !== null)).toHaveLength(24)
  })

  it('FR1.2 keeps the centre free whatever is put in it', () => {
    const check = checkCard(cardNumbers({ [CENTRE]: 40 }))

    expect(check.ok && check.numbers[CENTRE]).toBeNull()
  })

  it('FR1.3 accepts both ends of every column range and rejects one past them', () => {
    const lowest = { 0: 1, 1: 16, 2: 31, 3: 46, 4: 61 }
    const highest = { 20: 15, 21: 30, 22: 45, 23: 60, 24: 75 }
    expect(checkCard(cardNumbers({ ...lowest, ...highest })).ok).toBe(true)

    const tooLow = { 0: 0, 1: 15, 2: 30, 3: 45, 4: 60 }
    const tooHigh = { 20: 16, 21: 31, 22: 46, 23: 61, 24: 76 }
    expect(checkCard(cardNumbers({ ...tooLow, ...tooHigh }))).toEqual({
      ok: false,
      errors: [0, 1, 2, 3, 4, 20, 21, 22, 23, 24].map((square) => ({
        square,
        problem: 'out-of-range',
      })),
    })
  })

  it('FR1.3 reports missing, not whole and repeated numbers on their squares', () => {
    const check = checkCard(cardNumbers({ 0: null, 6: 17.5, 4: 65 }))

    // Square 24 already holds 65, so both squares with it are wrong.
    expect(check).toEqual({
      ok: false,
      errors: [
        { square: 0, problem: 'missing' },
        { square: 4, problem: 'repeated' },
        { square: 6, problem: 'not-whole' },
        { square: 24, problem: 'repeated' },
      ],
    })
  })

  it('FR1.3 reads typed text without guessing at anything that is not a whole number', () => {
    expect(parseWholeNumber(' 07 ')).toBe(7)
    expect(parseWholeNumber('  ')).toBeNull()
    expect(parseWholeNumber('1.5')).toBeNaN()
    expect(parseWholeNumber('1e1')).toBeNaN()
    expect(parseWholeNumber('abc')).toBeNaN()
  })
})
