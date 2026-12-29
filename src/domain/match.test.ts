import { describe, expect, it } from 'vitest'
import { cardNumbers } from '../test-helpers'
import {
  type ActionResult,
  addCard,
  createInitialState,
  deleteCard,
  editCard,
  enterNumber,
  findWinners,
  matchStatus,
  removeNumber,
  setRule,
  startNewMatch,
} from './match'
import type { AppState } from './types'

function accept(result: ActionResult): AppState {
  if (!result.ok) throw new Error(`Unexpected refusal: ${result.reason}`)
  return result.state
}

/** Card 1 holds 1, 16, 31, 46, 61 in its top row; each further card is shifted by one. */
function stateWithCards(count: number): AppState {
  let state = createInitialState()
  for (let i = 0; i < count; i++) state = accept(addCard(state, cardNumbers({}, i % 11)))
  return state
}

function enterAll(state: AppState, numbers: number[]): AppState {
  return numbers.reduce((current, number) => accept(enterNumber(current, number)), state)
}

const winnerIds = (state: AppState) => findWinners(state).map((winner) => winner.cardId)

const CARD_1_TOP_ROW = [1, 16, 31, 46, 61]

describe('cards', () => {
  it('FR1.1 gives new cards sequential IDs from 1', () => {
    expect(stateWithCards(3).cards.map((card) => card.id)).toEqual([1, 2, 3])
  })

  it('FR1.3 does not save a wrong card, and does not use up an ID', () => {
    const state = stateWithCards(1)
    const result = addCard(state, cardNumbers({ 0: 99 }))

    expect(result).toMatchObject({
      ok: false,
      errors: [{ square: 0, problem: 'out-of-range' }],
    })
    expect(accept(addCard(state, cardNumbers())).cards[1].id).toBe(2)
  })

  it('FR1.4 edits and deletes cards, keeps other IDs and never reuses a deleted one', () => {
    const edited = accept(editCard(stateWithCards(3), 2, cardNumbers({ 0: 15 })))
    expect(edited.cards[1]).toEqual({ id: 2, numbers: cardNumbers({ 0: 15 }) })

    const deleted = accept(deleteCard(edited, 3))
    expect(deleted.cards.map((card) => card.id)).toEqual([1, 2])
    const added = accept(addCard(deleted, cardNumbers()))
    expect(added.cards.map((card) => card.id)).toEqual([1, 2, 4])

    expect(editCard(added, 3, cardNumbers()).ok).toBe(false)
    expect(deleteCard(added, 3).ok).toBe(false)
  })
})

describe('card number', () => {
  const ids = (state: AppState) => state.cards.map((card) => card.id)

  it('FR1.1 changes the number and keeps the squares and the place in the list', () => {
    const before = stateWithCards(3)
    const after = accept(editCard(before, 2, before.cards[1].numbers, 27))
    expect(ids(after)).toEqual([1, 27, 3])
    expect(after.cards[1].numbers).toEqual(before.cards[1].numbers)
  })

  it('FR1.2 gives a new card the typed number', () => {
    expect(ids(accept(addCard(stateWithCards(1), cardNumbers(), 27)))).toEqual([1, 27])
  })

  it('FR1.3 refuses a number that another card has, and names it', () => {
    const state = stateWithCards(3)
    const refusal = {
      ok: false,
      reason: 'The card is not saved. Correct the card number.',
      cardIdProblem: 'Another card already has number 3.',
    }
    expect(addCard(state, cardNumbers(), 3)).toEqual(refusal)
    expect(editCard(state, 2, cardNumbers(), 3)).toEqual(refusal)
  })

  it.each([null, Number.NaN, 1.5, 0, -1, 1_000_000])('FR1.4 refuses %s as a number', (id) => {
    const state = stateWithCards(1)
    const refusal = { ok: false, cardIdProblem: 'Type a whole number from 1 to 999999.' }
    expect(addCard(state, cardNumbers(), id)).toMatchObject(refusal)
    expect(editCard(state, 1, cardNumbers(), id)).toMatchObject(refusal)
  })

  it('FR1.4 accepts both ends of the range', () => {
    const state = accept(addCard(createInitialState(), cardNumbers(), 999_999))
    expect(ids(accept(addCard(state, cardNumbers(), 1)))).toEqual([999_999, 1])
  })

  it('FR1.4 reports a wrong number and wrong squares together', () => {
    expect(addCard(stateWithCards(1), cardNumbers({ 0: 99 }), 1)).toEqual({
      ok: false,
      reason: 'The card is not saved. Correct the card number and the marked squares.',
      errors: [{ square: 0, problem: 'out-of-range' }],
      cardIdProblem: 'Another card already has number 1.',
    })
  })

  it('FR1.5 keeps a finished match when only the number changes', () => {
    const finished = enterAll(stateWithCards(2), CARD_1_TOP_ROW)
    const renumbered = accept(editCard(finished, 1, cardNumbers(), 27))
    expect(renumbered.drawn).toEqual(CARD_1_TOP_ROW)
    expect(winnerIds(renumbered)).toEqual([27])

    const changed = accept(editCard(finished, 1, cardNumbers({ 0: 15 }), 27))
    expect(changed.drawn).toEqual([])
  })

  it('FR1.6 refuses a new number during a match', () => {
    const playing = enterAll(stateWithCards(1), [1])
    expect(editCard(playing, 1, cardNumbers(), 27).ok).toBe(false)
  })

  it('FR1.7 suggests a number above every number used so far', () => {
    const renumbered = accept(editCard(stateWithCards(2), 1, cardNumbers(), 27))
    expect(renumbered.nextCardId).toBe(28)

    const lowered = accept(editCard(renumbered, 27, cardNumbers(), 5))
    expect(lowered.nextCardId).toBe(28)
    expect(accept(addCard(lowered, cardNumbers(), 9)).nextCardId).toBe(28)
  })

  it('FR1.7 accepts the typed number of a deleted card without suggesting it', () => {
    const deleted = accept(deleteCard(stateWithCards(3), 3))
    expect(deleted.nextCardId).toBe(4)
    expect(ids(accept(addCard(deleted, cardNumbers(), 3)))).toEqual([1, 2, 3])
  })
})

describe('playing', () => {
  it('FR2.1 has one way to win at a time, and refuses an unusable one', () => {
    const state = accept(setRule(createInitialState(), { kind: 'hits', count: 6 }))
    expect(state.rule).toEqual({ kind: 'hits', count: 6 })
    expect(accept(setRule(state, { kind: 'full' })).rule).toEqual({ kind: 'full' })
    expect(setRule(state, { kind: 'hits', count: 25 }).ok).toBe(false)
  })

  it('FR3.1 counts an entered number on every card that has it', () => {
    let state = accept(setRule(stateWithCards(2), { kind: 'hits', count: 1 }))
    // 3 is in row 3 of card 1 and in row 2 of card 2.
    state = enterAll(state, [3])
    expect(findWinners(state)).toEqual([
      { cardId: 1, squares: [10] },
      { cardId: 2, squares: [5] },
    ])
  })

  it('FR3.2 refuses numbers outside 1-75 and repeated numbers, and accepts both ends', () => {
    const state = enterAll(stateWithCards(1), [1, 75])
    for (const number of [0, 76, -1, 1.5, Number.NaN]) {
      expect(enterNumber(state, number)).toEqual({
        ok: false,
        reason: 'Type a whole number from 1 to 75.',
      })
    }
    expect(enterNumber(state, 75)).toEqual({
      ok: false,
      reason: '75 was already entered in this match.',
    })
    expect(state.drawn).toEqual([1, 75])
  })

  it('FR3.3 keeps the numbers in the order they were entered', () => {
    expect(enterAll(stateWithCards(1), [40, 2, 75]).drawn).toEqual([40, 2, 75])
  })

  it('FR3.4 reopens the match when a removed number leaves no winner', () => {
    const won = enterAll(stateWithCards(1), CARD_1_TOP_ROW)
    expect(matchStatus(won)).toBe('finished')

    const reopened = accept(removeNumber(won, 16))
    expect(winnerIds(reopened)).toEqual([])
    expect(matchStatus(reopened)).toBe('playing')
    expect(matchStatus(accept(enterNumber(reopened, 16)))).toBe('finished')
  })

  it('FR3.4 keeps the BINGO when a removed number was not needed for it', () => {
    const won = enterAll(stateWithCards(1), [75, ...CARD_1_TOP_ROW])
    expect(winnerIds(accept(removeNumber(won, 75)))).toEqual([1])
    expect(removeNumber(won, 74).ok).toBe(false)
  })

  it('FR3.5 locks cards and the way to win from the first number to the end', () => {
    const playing = enterAll(stateWithCards(2), [1])
    const changes = (state: AppState) => [
      addCard(state, cardNumbers()),
      editCard(state, 1, cardNumbers({}, 5)),
      deleteCard(state, 1),
      setRule(state, { kind: 'full' }),
    ]

    expect(changes(playing).map((result) => result.ok)).toEqual([false, false, false, false])

    const finished = enterAll(playing, CARD_1_TOP_ROW.slice(1))
    for (const result of changes(finished)) {
      expect(accept(result).drawn).toEqual([])
    }
  })

  it('FR3.5 keeps a finished match when a change changes nothing', () => {
    const finished = enterAll(stateWithCards(1), CARD_1_TOP_ROW)
    expect(accept(setRule(finished, { kind: 'horizontal' }))).toBe(finished)
    expect(accept(editCard(finished, 1, cardNumbers()))).toBe(finished)
  })
})

describe('BINGO and new match', () => {
  it('FR4.1 finds the winning card on the number that completes it', () => {
    const almost = enterAll(stateWithCards(2), CARD_1_TOP_ROW.slice(0, 4))
    expect(winnerIds(almost)).toEqual([])
    expect(winnerIds(enterAll(almost, [61]))).toEqual([1])
  })

  it('FR4.2 finds every card that wins on the same number', () => {
    let state = stateWithCards(2)
    // Card 3 has card 1's numbers in its top row, in a different second row.
    state = accept(addCard(state, cardNumbers({ 5: 12, 6: 27 })))
    state = enterAll(state, CARD_1_TOP_ROW)
    expect(winnerIds(state)).toEqual([1, 3])
  })

  it('FR4.3 accepts no more numbers after a BINGO', () => {
    const won = enterAll(stateWithCards(1), CARD_1_TOP_ROW)
    expect(enterNumber(won, 75)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('match is over'),
    })
  })

  it('FR5.1 FR5.2 clears only the numbers for a new match', () => {
    const chosen = accept(setRule(stateWithCards(2), { kind: 'hits', count: 2 }))
    const next = startNewMatch(enterAll(chosen, [1, 16]))
    expect(next).toEqual(chosen)
    expect(matchStatus(next)).toBe('ready')
  })

  it('NFR3 checks 200 cards within 1 second of a number', () => {
    let state = accept(setRule(createInitialState(), { kind: 'full' }))
    for (let i = 0; i < 200; i++) {
      state = accept(addCard(state, cardNumbers({ 0: 15 }, i % 10)))
    }
    // Every card holds 15, so it is the number that completes all of them.
    const others = Array.from({ length: 75 }, (_, i) => i + 1).filter((number) => number !== 15)
    state = enterAll(state, others)

    const start = performance.now()
    const winners = findWinners(accept(enterNumber(state, 15)))
    const elapsed = performance.now() - start

    expect(winners).toHaveLength(200)
    expect(elapsed).toBeLessThan(1000)
  })
})
