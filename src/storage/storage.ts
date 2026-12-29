import { CENTRE, checkCard, MAX_NUMBER, SQUARE_COUNT } from '../domain/card'
import { createInitialState } from '../domain/match'
import { findRuleProblem, SHAPES } from '../domain/rules'
import type { AppState, Card, ShapeName, WinRule } from '../domain/types'

export const STORAGE_KEY = 'bingo-cards:v1'
export const UNREADABLE_KEY = `${STORAGE_KEY}:unreadable`

export interface LoadResult {
  state: AppState
  /** What to tell the person when their saved data could not be used, otherwise `null`. */
  problem: string | null
}

export type SaveResult = { ok: true } | { ok: false; reason: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0
}

function readCard(value: unknown): Card | null {
  if (!isRecord(value) || !isPositiveInteger(value.id)) return null
  const { id, numbers } = value
  if (!Array.isArray(numbers) || numbers.length !== SQUARE_COUNT || numbers[CENTRE] !== null) {
    return null
  }
  const check = checkCard(numbers)
  return check.ok ? { id, numbers: check.numbers } : null
}

function readRule(value: unknown): WinRule | null {
  if (!isRecord(value)) return null
  let rule: WinRule
  switch (value.kind) {
    case 'horizontal':
    case 'vertical':
    case 'diagonal':
    case 'full':
      return { kind: value.kind }
    case 'shape':
      if (typeof value.shape !== 'string' || !Object.hasOwn(SHAPES, value.shape)) return null
      return { kind: 'shape', shape: value.shape as ShapeName }
    case 'custom':
      if (!Array.isArray(value.squares)) return null
      rule = { kind: 'custom', squares: value.squares }
      break
    case 'hits':
      if (typeof value.count !== 'number') return null
      rule = { kind: 'hits', count: value.count }
      break
    default:
      return null
  }
  return findRuleProblem(rule) === null ? rule : null
}

function hasRepeats(values: number[]): boolean {
  return new Set(values).size !== values.length
}

/** Reads saved text. Returns `null` unless every part of it is valid. */
function readState(text: string): AppState | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(value) || !Array.isArray(value.cards) || !Array.isArray(value.drawn)) return null

  const { nextCardId, drawn } = value
  const cards = value.cards.map(readCard)
  if (!cards.every((card) => card !== null) || !isPositiveInteger(nextCardId)) return null
  if (hasRepeats(cards.map((card) => card.id))) return null
  if (cards.some((card) => card.id >= nextCardId)) return null

  const isDrawable = (number: unknown) => isPositiveInteger(number) && number <= MAX_NUMBER
  if (!drawn.every(isDrawable) || hasRepeats(drawn)) return null

  const rule = readRule(value.rule)
  return rule && { cards, nextCardId, rule, drawn }
}

/** Reads the saved data. It never writes, so data that cannot be read stays where it is. */
export function loadState(): LoadResult {
  let text: string | null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    console.error('Bingo Cards could not open the saved data.', error)
    return {
      state: createInitialState(),
      problem:
        'This browser is blocking saved data, so the app cannot open or keep your cards. ' +
        'Check that you are not in a private window and that cookies are allowed.',
    }
  }

  if (text === null) return { state: createInitialState(), problem: null }
  const state = readState(text)
  if (state) return { state, problem: null }
  return {
    state: createInitialState(),
    problem:
      'Your saved cards could not be read, so the app started empty. ' +
      'The unreadable data has not been deleted from this phone.',
  }
}

/** Copies unreadable data to a key of its own, never over an earlier copy. */
function keepUnreadable(text: string) {
  let key = UNREADABLE_KEY
  for (let copy = 2; ; copy++) {
    const existing = localStorage.getItem(key)
    if (existing === text) return
    if (existing === null) break
    key = `${UNREADABLE_KEY}:${copy}`
  }
  localStorage.setItem(key, text)
}

/**
 * Saves everything. Stored data that cannot be read is copied first; when the
 * copy fails, nothing is overwritten and the save fails.
 */
export function saveState(state: AppState): SaveResult {
  try {
    const current = localStorage.getItem(STORAGE_KEY)
    if (current !== null && readState(current) === null) keepUnreadable(current)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { ok: true }
  } catch (error) {
    console.error('Bingo Cards could not save.', error)
    return {
      ok: false,
      reason:
        'Your latest changes could not be saved, and will be lost when the app closes. ' +
        "The browser's storage may be full or blocked.",
    }
  }
}
