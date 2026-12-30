import { CARD_SIZE, CENTRE, SQUARE_COUNT } from './card'
import type { Card, LineKind, ShapeName, WinRule } from './types'

export const MIN_HITS = 1
export const MAX_HITS = SQUARE_COUNT - 1

const INDEXES = [0, 1, 2, 3, 4]
const ALL_SQUARES = Array.from({ length: SQUARE_COUNT }, (_, square) => square)

const ROWS = INDEXES.map((row) => INDEXES.map((column) => row * CARD_SIZE + column))
const COLUMNS = INDEXES.map((column) => INDEXES.map((row) => row * CARD_SIZE + column))
const DIAGONALS = [INDEXES.map((i) => i * CARD_SIZE + i), INDEXES.map((i) => i * CARD_SIZE + 4 - i)]

const LINES: Record<LineKind, number[][]> = {
  horizontal: ROWS,
  vertical: COLUMNS,
  diagonal: DIAGONALS,
}

function union(...groups: number[][]): number[] {
  return [...new Set(groups.flat())].sort((a, b) => a - b)
}

/** The squares of each ready-made shape. */
export const SHAPES: Record<ShapeName, number[]> = {
  l: union(COLUMNS[0], ROWS[4]),
  x: union(...DIAGONALS),
  t: union(ROWS[0], COLUMNS[2]),
  plus: union(ROWS[2], COLUMNS[2]),
  corners: [0, 4, 20, 24],
  frame: union(ROWS[0], ROWS[4], COLUMNS[0], COLUMNS[4]),
}

/** Why a way to win cannot be used. */
export type RuleProblem = 'hits-out-of-range' | 'squares-not-on-card' | 'no-square'

/** Every set of squares that wins under a line, full card or shape. Hits have no fixed squares. */
export function winningPatterns(rule: Exclude<WinRule, { kind: 'hits' }>): number[][] {
  switch (rule.kind) {
    case 'full':
      return [ALL_SQUARES]
    case 'shape':
      return [SHAPES[rule.shape]]
    case 'custom':
      return [rule.squares]
    default:
      return LINES[rule.kind]
  }
}

/** Says why a way to win cannot be used, or returns `null` when it can. */
export function findRuleProblem(rule: WinRule): RuleProblem | null {
  if (rule.kind === 'hits') {
    const isValid =
      Number.isInteger(rule.count) && rule.count >= MIN_HITS && rule.count <= MAX_HITS
    return isValid ? null : 'hits-out-of-range'
  }
  if (rule.kind === 'custom') {
    const areSquares = rule.squares.every(
      (square) => Number.isInteger(square) && square >= 0 && square < SQUARE_COUNT,
    )
    if (!areSquares || new Set(rule.squares).size !== rule.squares.length) {
      return 'squares-not-on-card'
    }
    if (!rule.squares.some((square) => square !== CENTRE)) return 'no-square'
  }
  return null
}

/** The squares whose number has been drawn. The free centre is never one of them. */
export function markedSquares(card: Card, drawn: ReadonlySet<number>): number[] {
  return ALL_SQUARES.filter((square) => {
    const number = card.numbers[square]
    return number !== null && drawn.has(number)
  })
}

/**
 * The squares that make a card win, or an empty list when it does not win.
 * The free centre counts for lines, shapes and full card, but is not a hit.
 */
export function winningSquares(card: Card, rule: WinRule, drawn: ReadonlySet<number>): number[] {
  const marked = markedSquares(card, drawn)
  if (rule.kind === 'hits') return marked.length >= rule.count ? marked : []

  const covered = new Set([...marked, CENTRE])
  const completed = winningPatterns(rule).filter((pattern) =>
    pattern.every((square) => covered.has(square)),
  )
  return union(...completed)
}
