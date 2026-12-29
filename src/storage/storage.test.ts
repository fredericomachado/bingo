import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createInitialState, editCard } from '../domain/match'
import type { AppState, WinRule } from '../domain/types'
import { cardNumbers } from '../test-helpers'
import { loadState, saveState, STORAGE_KEY, UNREADABLE_KEY } from './storage'

function savedState(overrides: Partial<AppState> = {}): AppState {
  return {
    cards: [
      { id: 1, numbers: cardNumbers() },
      { id: 3, numbers: cardNumbers({}, 4) },
    ],
    nextCardId: 5,
    rule: { kind: 'custom', squares: [0, 12, 24] },
    drawn: [40, 2],
    ...overrides,
  }
}

function blockWrites() {
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
}

describe('saving', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('NFR2 starts empty, without a problem, when nothing was saved', () => {
    expect(loadState()).toEqual({ state: createInitialState(), problem: null })
  })

  it.each<WinRule>([
    { kind: 'horizontal' },
    { kind: 'vertical' },
    { kind: 'diagonal' },
    { kind: 'full' },
    { kind: 'shape', shape: 'frame' },
    { kind: 'custom', squares: [0, 12, 24] },
    { kind: 'hits', count: 24 },
  ])('NFR2 loads back exactly what was saved with $kind', (rule) => {
    const state = savedState({ rule })
    expect(saveState(state)).toEqual({ ok: true })
    expect(loadState()).toEqual({ state, problem: null })
  })

  it('NFR2 reports a failed save and keeps what was saved before', () => {
    const before = savedState()
    saveState(before)
    blockWrites()

    const result = saveState(savedState({ drawn: [40, 2, 7] }))
    expect(result).toMatchObject({ ok: false, reason: expect.stringMatching(/not be saved/) })
    expect(loadState().state).toEqual(before)
  })

  it('NFR2 reports blocked storage when loading', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError')
    })
    expect(loadState()).toEqual({
      state: createInitialState(),
      problem: expect.stringMatching(/blocking saved data/),
    })
  })

  it.each<[string, string]>([
    ['text that is not JSON', '{"cards": ['],
    ['another shape of data', '[]'],
    ['a wrong card', JSON.stringify(savedState({ cards: [{ id: 1, numbers: [1, 2] }] }))],
    ['an ID that would be given out again', JSON.stringify(savedState({ nextCardId: 3 }))],
    ['a number that cannot be drawn', JSON.stringify(savedState({ drawn: [76] }))],
    ['an unusable way to win', JSON.stringify(savedState({ rule: { kind: 'hits', count: 0 } }))],
  ])('NFR2 says so, and changes nothing, when it finds %s', (_name, text) => {
    localStorage.setItem(STORAGE_KEY, text)

    expect(loadState()).toEqual({
      state: createInitialState(),
      problem: expect.stringMatching(/could not be read/),
    })
    expect(localStorage.getItem(STORAGE_KEY)).toBe(text)
  })

  it('NFR2 copies unreadable data before saving over it, and keeps earlier copies', () => {
    localStorage.setItem(STORAGE_KEY, 'first')
    expect(saveState(savedState())).toEqual({ ok: true })
    expect(localStorage.getItem(UNREADABLE_KEY)).toBe('first')
    expect(loadState().state).toEqual(savedState())

    localStorage.setItem(STORAGE_KEY, 'second')
    saveState(savedState())
    expect(localStorage.getItem(UNREADABLE_KEY)).toBe('first')
    expect(localStorage.getItem(`${UNREADABLE_KEY}:2`)).toBe('second')
  })

  it('NFR2 does not overwrite unreadable data that it cannot copy', () => {
    localStorage.setItem(STORAGE_KEY, 'unreadable')
    const realSetItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key.startsWith(UNREADABLE_KEY)) throw new DOMException('Full', 'QuotaExceededError')
      realSetItem.call(this, key, value)
    })

    expect(saveState(savedState()).ok).toBe(false)
    expect(localStorage.getItem(STORAGE_KEY)).toBe('unreadable')
  })
})

describe('card number', () => {
  it('NFR1 loads data saved before card numbers could be changed, and keeps a new number', () => {
    // The text itself, so a change of the saved format cannot go unnoticed.
    const text =
      '{"cards":[{"id":2,"numbers":[1,16,31,46,61,2,17,32,47,62,3,18,null,48,63,4,19,34,49,64,5,20,35,50,65]}],' +
      '"nextCardId":4,"rule":{"kind":"shape","shape":"corners"},"drawn":[40,2]}'
    localStorage.setItem(STORAGE_KEY, text)

    const { state, problem } = loadState()
    expect(problem).toBeNull()
    expect(state).toEqual({
      cards: [{ id: 2, numbers: cardNumbers() }],
      nextCardId: 4,
      rule: { kind: 'shape', shape: 'corners' },
      drawn: [40, 2],
    })

    const renumbered = editCard({ ...state, drawn: [] }, 2, cardNumbers(), 27)
    if (!renumbered.ok) throw new Error(renumbered.reason)
    expect(saveState(renumbered.state)).toEqual({ ok: true })
    expect(loadState()).toEqual({ state: renumbered.state, problem: null })
    expect(loadState().state.cards[0].id).toBe(27)
  })
})
