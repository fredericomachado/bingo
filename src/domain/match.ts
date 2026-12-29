import { checkCard, MAX_NUMBER, type SquareError } from './card'
import { findRuleProblem, winningSquares } from './rules'
import type { AppState, WinRule } from './types'

export type MatchStatus =
  /** No number entered yet. */
  | 'ready'
  /** Numbers entered and no winner yet: cards and the way to win are locked. */
  | 'playing'
  /** At least one card has won. */
  | 'finished'

export interface Winner {
  cardId: number
  squares: number[]
}

/** A refused action says why and leaves the state it was given as it was. */
export type ActionResult =
  | { ok: true; state: AppState }
  | { ok: false; reason: string; errors?: SquareError[] }

const LOCKED_REASON = 'Cards and the way to win are locked until this match ends.'

export function createInitialState(): AppState {
  return { cards: [], nextCardId: 1, rule: { kind: 'horizontal' }, drawn: [] }
}

/** Every winning card, worked out from the numbers entered so far. */
export function findWinners({ cards, rule, drawn }: AppState): Winner[] {
  const drawnSet = new Set(drawn)
  return cards
    .map((card) => ({ cardId: card.id, squares: winningSquares(card, rule, drawnSet) }))
    .filter((winner) => winner.squares.length > 0)
}

export function matchStatus(state: AppState): MatchStatus {
  if (state.drawn.length === 0) return 'ready'
  return findWinners(state).length > 0 ? 'finished' : 'playing'
}

/** Clears the entered numbers. Cards, their IDs and the way to win stay. */
export function startNewMatch(state: AppState): AppState {
  return { ...state, drawn: [] }
}

/**
 * Changing the cards or the way to win is refused during a match. After a BINGO
 * it also starts a new match, because the announced result was worked out from
 * them. Callers ask the person before keeping such a change.
 */
function changeSetup(state: AppState, change: Partial<AppState>): ActionResult {
  return { ok: true, state: { ...startNewMatch(state), ...change } }
}

function refuse(reason: string, errors?: SquareError[]): ActionResult {
  return errors ? { ok: false, reason, errors } : { ok: false, reason }
}

const WRONG_SQUARES_REASON = 'The card is not saved. Correct the marked squares.'

export function addCard(state: AppState, numbers: readonly (number | null)[]): ActionResult {
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
  const check = checkCard(numbers)
  if (!check.ok) return refuse(WRONG_SQUARES_REASON, check.errors)

  const card = { id: state.nextCardId, numbers: check.numbers }
  return changeSetup(state, { cards: [...state.cards, card], nextCardId: card.id + 1 })
}

export function editCard(
  state: AppState,
  cardId: number,
  numbers: readonly (number | null)[],
): ActionResult {
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
  const current = state.cards.find((card) => card.id === cardId)
  if (!current) return refuse(`There is no card ${cardId}.`)
  const check = checkCard(numbers)
  if (!check.ok) return refuse(WRONG_SQUARES_REASON, check.errors)
  if (check.numbers.every((number, square) => number === current.numbers[square])) {
    return { ok: true, state }
  }

  const cards = state.cards.map((card) =>
    card.id === cardId ? { id: cardId, numbers: check.numbers } : card,
  )
  return changeSetup(state, { cards })
}

export function deleteCard(state: AppState, cardId: number): ActionResult {
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
  const cards = state.cards.filter((card) => card.id !== cardId)
  if (cards.length === state.cards.length) return refuse(`There is no card ${cardId}.`)
  return changeSetup(state, { cards })
}

function isSameRule(a: WinRule, b: WinRule): boolean {
  if (a.kind === 'shape' && b.kind === 'shape') return a.shape === b.shape
  if (a.kind === 'hits' && b.kind === 'hits') return a.count === b.count
  if (a.kind === 'custom' && b.kind === 'custom') {
    return a.squares.length === b.squares.length && a.squares.every((s) => b.squares.includes(s))
  }
  return a.kind === b.kind
}

export function setRule(state: AppState, rule: WinRule): ActionResult {
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
  const problem = findRuleProblem(rule)
  if (problem) return refuse(problem)
  return isSameRule(state.rule, rule) ? { ok: true, state } : changeSetup(state, { rule })
}

export function enterNumber(state: AppState, number: number): ActionResult {
  if (matchStatus(state) === 'finished') {
    return refuse('This match is over. Start a new match to enter more numbers.')
  }
  if (!Number.isInteger(number) || number < 1 || number > MAX_NUMBER) {
    return refuse(`Type a whole number from 1 to ${MAX_NUMBER}.`)
  }
  if (state.drawn.includes(number)) return refuse(`${number} was already entered in this match.`)
  // Without this, a first number would lock an empty card list.
  if (state.cards.length === 0) return refuse('Add a card before entering numbers.')
  return { ok: true, state: { ...state, drawn: [...state.drawn, number] } }
}

/** Allowed at any time, also after a BINGO: the match goes on if no card wins any more. */
export function removeNumber(state: AppState, number: number): ActionResult {
  if (!state.drawn.includes(number)) return refuse(`${number} was not entered in this match.`)
  return { ok: true, state: { ...state, drawn: state.drawn.filter((other) => other !== number) } }
}
