import { checkCard, MAX_NUMBER, type SquareError } from './card'
import { findRuleProblem, winningSquares } from './rules'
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

export interface Refusal {
  ok: false
  reason: string
  /** A card's wrong squares. */
  errors?: SquareError[]
  /** What is wrong with a card's number. */
  cardIdProblem?: string
}

/** Card numbers have up to 6 digits. */
export const MAX_CARD_ID = 999_999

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

function refuse(reason: string): Refusal {
  return { ok: false, reason }
}

/** Says why a card cannot have this ID, or returns `null` when it can. */
function findCardIdProblem(id: number, otherCards: readonly Card[]): string | null {
  if (!Number.isInteger(id) || id < 1 || id > MAX_CARD_ID) {
    return `Type a whole number from 1 to ${MAX_CARD_ID}.`
  }
  return otherCards.some((card) => card.id === id) ? `Another card already has number ${id}.` : null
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
    const reason = 'The card is not saved. Correct the marked squares.'
    return { ok: false, reason, errors: check.errors }
  }
  if (check.ok) {
    return { ok: false, reason: 'The card is not saved. Correct the card number.', cardIdProblem }
  }
  const reason = 'The card is not saved. Correct the card number and the marked squares.'
  return { ok: false, reason, errors: check.errors, cardIdProblem }
}

/** `id` is the typed card number: `null` when empty, `NaN` when it is not a whole number. */
export function addCard(
  state: AppState,
  numbers: readonly (number | null)[],
  id: number | null = state.nextCardId,
): ActionResult {
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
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
  if (matchStatus(state) === 'playing') return refuse(LOCKED_REASON)
  const current = state.cards.find((card) => card.id === cardId)
  if (!current) return refuse(`There is no card ${cardId}.`)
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
