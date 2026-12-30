import { checkCard, MAX_NUMBER, type SquareError } from './card'
import { findRuleProblem, type RuleProblem, winningSquares } from './rules'
import type { AppState, Card, WinRule } from './types'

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
export type ActionResult = { ok: true; state: AppState } | Refusal

/** Why an action was refused, as a code with its values. The screens turn it into text. */
export type RefusalReason =
  | { code: 'locked' }
  | { code: 'unknown-card'; id: number }
  | { code: 'wrong-squares' | 'wrong-card-number' | 'wrong-card-number-and-squares' }
  | { code: RuleProblem }
  | { code: 'match-over' | 'number-out-of-range' | 'no-cards' }
  | { code: 'already-entered' | 'not-entered'; number: number }

export type CardIdProblem = { code: 'out-of-range' } | { code: 'taken'; id: number }

export interface Refusal {
  ok: false
  reason: RefusalReason
  /** A card's wrong squares. */
  errors?: SquareError[]
  /** What is wrong with a card's number. */
  cardIdProblem?: CardIdProblem
}

/** Card numbers have up to 6 digits. */
export const MAX_CARD_ID = 999_999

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

function refuse(reason: RefusalReason): Refusal {
  return { ok: false, reason }
}

/** Says why a card cannot have this ID, or returns `null` when it can. */
function findCardIdProblem(id: number, otherCards: readonly Card[]): CardIdProblem | null {
  if (!Number.isInteger(id) || id < 1 || id > MAX_CARD_ID) return { code: 'out-of-range' }
  return otherCards.some((card) => card.id === id) ? { code: 'taken', id } : null
}

/** Checks a card's ID and squares together, so one refusal names every problem. */
function checkEntries(
  id: number | null,
  numbers: readonly (number | null)[],
  otherCards: readonly Card[],
): { ok: true; card: Card } | Refusal {
  const cardId = id ?? Number.NaN
  const cardIdProblem = findCardIdProblem(cardId, otherCards)
  const check = checkCard(numbers)
  if (cardIdProblem === null) {
    if (check.ok) return { ok: true, card: { id: cardId, numbers: check.numbers } }
    return { ...refuse({ code: 'wrong-squares' }), errors: check.errors }
  }
  if (check.ok) return { ...refuse({ code: 'wrong-card-number' }), cardIdProblem }
  return {
    ...refuse({ code: 'wrong-card-number-and-squares' }),
    errors: check.errors,
    cardIdProblem,
  }
}

/** `id` is the typed card number: `null` when empty, `NaN` when it is not a whole number. */
export function addCard(
  state: AppState,
  numbers: readonly (number | null)[],
  id: number | null = state.nextCardId,
): ActionResult {
  if (matchStatus(state) === 'playing') return refuse({ code: 'locked' })
  const check = checkEntries(id, numbers, state.cards)
  if (!check.ok) return check

  return changeSetup(state, {
    cards: [...state.cards, check.card],
    nextCardId: Math.max(state.nextCardId, check.card.id + 1),
  })
}

/** `newId` is the typed card number, as in `addCard`. Changing only that keeps the match. */
export function editCard(
  state: AppState,
  cardId: number,
  numbers: readonly (number | null)[],
  newId: number | null = cardId,
): ActionResult {
  if (matchStatus(state) === 'playing') return refuse({ code: 'locked' })
  const current = state.cards.find((card) => card.id === cardId)
  if (!current) return refuse({ code: 'unknown-card', id: cardId })
  const otherCards = state.cards.filter((card) => card !== current)
  const check = checkEntries(newId, numbers, otherCards)
  if (!check.ok) return check

  const { card } = check
  const hasSameNumbers = card.numbers.every((number, square) => number === current.numbers[square])
  if (hasSameNumbers && card.id === cardId) return { ok: true, state }

  const change = {
    cards: state.cards.map((other) => (other === current ? card : other)),
    nextCardId: Math.max(state.nextCardId, card.id + 1),
  }
  return hasSameNumbers ? { ok: true, state: { ...state, ...change } } : changeSetup(state, change)
}

export function deleteCard(state: AppState, cardId: number): ActionResult {
  if (matchStatus(state) === 'playing') return refuse({ code: 'locked' })
  const cards = state.cards.filter((card) => card.id !== cardId)
  if (cards.length === state.cards.length) return refuse({ code: 'unknown-card', id: cardId })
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
  if (matchStatus(state) === 'playing') return refuse({ code: 'locked' })
  const problem = findRuleProblem(rule)
  if (problem) return refuse({ code: problem })
  return isSameRule(state.rule, rule) ? { ok: true, state } : changeSetup(state, { rule })
}

export function enterNumber(state: AppState, number: number): ActionResult {
  if (matchStatus(state) === 'finished') return refuse({ code: 'match-over' })
  if (!Number.isInteger(number) || number < 1 || number > MAX_NUMBER) {
    return refuse({ code: 'number-out-of-range' })
  }
  if (state.drawn.includes(number)) return refuse({ code: 'already-entered', number })
  // Without this, a first number would lock an empty card list.
  if (state.cards.length === 0) return refuse({ code: 'no-cards' })
  return { ok: true, state: { ...state, drawn: [...state.drawn, number] } }
}

/** Allowed at any time, also after a BINGO: the match goes on if no card wins any more. */
export function removeNumber(state: AppState, number: number): ActionResult {
  if (!state.drawn.includes(number)) return refuse({ code: 'not-entered', number })
  return { ok: true, state: { ...state, drawn: state.drawn.filter((other) => other !== number) } }
}
