import { describe, expect, it } from 'vitest'
import { cardNumbers } from '../test-helpers'
import { CENTRE } from './card'
import { findRuleProblem, markedSquares, winningSquares } from './rules'
import type { Card, ShapeName, WinRule } from './types'

const card: Card = { id: 1, numbers: cardNumbers() }

/** Draws the numbers on the given squares of the card, and returns the squares that win. */
function play(rule: WinRule, squares: number[]): number[] {
  const drawn = squares.flatMap((square) => card.numbers[square] ?? [])
  return winningSquares(card, rule, new Set(drawn))
}

/** A win needs every square: drawing them all wins, and leaving out any single one does not. */
function expectWinNeedsAll(rule: WinRule, squares: number[]) {
  expect(play(rule, squares)).toEqual(squares)
  for (const missing of squares.filter((square) => square !== CENTRE)) {
    const oneShort = squares.filter((square) => square !== missing)
    expect(play(rule, oneShort), `without square ${missing}`).toEqual([])
  }
}

describe('ways to win', () => {
  it('FR2.2 wins with any one row, and not one square short', () => {
    for (const start of [0, 5, 10, 15, 20]) {
      expectWinNeedsAll(
        { kind: 'horizontal' },
        [0, 1, 2, 3, 4].map((i) => start + i),
      )
    }
    expect(play({ kind: 'horizontal' }, [0, 5, 10, 15, 20])).toEqual([])
  })

  it('FR2.2 wins with any one column, and not one square short', () => {
    for (const start of [0, 1, 2, 3, 4]) {
      expectWinNeedsAll(
        { kind: 'vertical' },
        [0, 5, 10, 15, 20].map((i) => start + i),
      )
    }
    expect(play({ kind: 'vertical' }, [0, 1, 2, 3, 4])).toEqual([])
  })

  it('FR2.2 wins with either diagonal, and not one square short', () => {
    expectWinNeedsAll({ kind: 'diagonal' }, [0, 6, 12, 18, 24])
    expectWinNeedsAll({ kind: 'diagonal' }, [4, 8, 12, 16, 20])
  })

  it('FR2.3 wins with all 24 numbers, and not with 23', () => {
    expectWinNeedsAll(
      { kind: 'full' },
      Array.from({ length: 25 }, (_, square) => square),
    )
  })

  it.each<[ShapeName, number[]]>([
    ['l', [0, 5, 10, 15, 20, 21, 22, 23, 24]],
    ['x', [0, 4, 6, 8, 12, 16, 18, 20, 24]],
    ['t', [0, 1, 2, 3, 4, 7, 12, 17, 22]],
    ['plus', [2, 7, 10, 11, 12, 13, 14, 17, 22]],
    ['corners', [0, 4, 20, 24]],
    ['frame', [0, 1, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 21, 22, 23, 24]],
  ])('FR2.4 wins with the ready-made shape "%s", and not one square short', (shape, squares) => {
    expectWinNeedsAll({ kind: 'shape', shape }, squares)
  })

  it('FR2.5 wins with a drawn shape, which needs a square besides the centre', () => {
    expectWinNeedsAll({ kind: 'custom', squares: [1, 12, 19] }, [1, 12, 19])

    expect(findRuleProblem({ kind: 'custom', squares: [1] })).toBeNull()
    expect(findRuleProblem({ kind: 'custom', squares: [] })).toMatch(/at least one square/)
    expect(findRuleProblem({ kind: 'custom', squares: [CENTRE] })).toMatch(/at least one square/)
    expect(findRuleProblem({ kind: 'custom', squares: [25] })).toMatch(/not on a card/)
  })

  it('FR2.6 wins with at least the chosen number of hits, from 1 to 24', () => {
    const rule: WinRule = { kind: 'hits', count: 6 }
    expect(play(rule, [0, 3, 9, 16, 22])).toEqual([])
    expect(play(rule, [0, 3, 9, 16, 22, 24])).toEqual([0, 3, 9, 16, 22, 24])
    expect(play(rule, [0, 1, 3, 9, 16, 22, 24])).toHaveLength(7)

    expect(findRuleProblem({ kind: 'hits', count: 1 })).toBeNull()
    expect(findRuleProblem({ kind: 'hits', count: 24 })).toBeNull()
    for (const count of [0, 25, 2.5, Number.NaN]) {
      expect(findRuleProblem({ kind: 'hits', count })).toMatch(/from 1 to 24/)
    }
  })

  it('FR2.7 counts the free centre for lines, shapes and full card but not as a hit', () => {
    const fourOfMiddleRow = [10, 11, 13, 14]
    expect(play({ kind: 'horizontal' }, fourOfMiddleRow)).toEqual([10, 11, 12, 13, 14])
    expect(play({ kind: 'hits', count: 5 }, fourOfMiddleRow)).toEqual([])
    expect(play({ kind: 'hits', count: 4 }, fourOfMiddleRow)).toEqual(fourOfMiddleRow)
  })

  it('FR4.4 gives every completed line as winning squares, apart from other marks', () => {
    const topRow = [0, 1, 2, 3, 4]
    const bottomRow = [20, 21, 22, 23, 24]
    const extra = 7
    const drawn = new Set([...topRow, ...bottomRow, extra].flatMap((s) => card.numbers[s] ?? []))

    expect(winningSquares(card, { kind: 'horizontal' }, drawn)).toEqual([...topRow, ...bottomRow])
    expect(markedSquares(card, drawn)).toEqual([...topRow, extra, ...bottomRow])
  })
})
