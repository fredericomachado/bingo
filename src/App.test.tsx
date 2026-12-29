import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { createInitialState } from './domain/match'
import type { AppState } from './domain/types'
import { loadState, saveState, STORAGE_KEY } from './storage/storage'
import { cardNumbers } from './test-helpers'

const TOP_ROW = [1, 16, 31, 46, 61]

/** Cards 1 and 2 share their top row; card 3 has none of its numbers. */
function threeCards(overrides: Partial<AppState> = {}): AppState {
  return {
    ...createInitialState(),
    cards: [
      { id: 1, numbers: cardNumbers({}, 6) },
      { id: 2, numbers: cardNumbers() },
      { id: 3, numbers: cardNumbers({ 5: 12, 6: 27 }) },
    ],
    nextCardId: 4,
    ...overrides,
  }
}

/** Opens the app with the given data already saved on the phone. */
function openApp(state?: AppState) {
  if (state) saveState(state)
  const user = userEvent.setup()
  const { unmount } = render(<App />)
  return {
    user,
    tap: (testId: string) => user.click(screen.getByTestId(testId)),
    enter: (number: number | string) =>
      user.type(screen.getByTestId('match-panel-number-input'), `${number}{Enter}`),
    reload: () => {
      unmount()
      render(<App />)
    },
  }
}

const announcement = () => screen.getByTestId('match-panel-announcement')
const drawnNumbers = () =>
  within(screen.getByTestId('drawn-numbers'))
    .queryAllByRole('listitem')
    .map((item) => Number.parseInt(item.textContent ?? '', 10))
const cardOrder = () => screen.getAllByRole('heading', { name: /^Card \d/ }).map((h) => h.textContent)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('cards', () => {
  it('FR1.1 FR1.2 adds a typed card and shows it with ID 1', async () => {
    const { user, tap } = openApp()
    await tap('card-list-add-button')
    for (const [square, number] of cardNumbers().entries()) {
      if (number === null) continue
      await user.type(screen.getByTestId(`card-editor-square-${square}`), String(number))
    }
    await tap('card-editor-save-button')

    const card = within(screen.getByTestId('card-1'))
    expect(card.getByRole('heading', { name: 'Card 1' })).toBeVisible()
    expect(screen.getByTestId('card-1-square-24')).toHaveTextContent('65')
    expect(screen.getByTestId('card-1-square-12')).toHaveTextContent('Free')
  })

  it('FR1.3 marks the wrong squares and does not save the card', async () => {
    const { user, tap } = openApp(threeCards())
    await tap('card-1-edit-button')
    const square = screen.getByTestId('card-editor-square-0')
    await user.clear(square)
    await user.type(square, '16')
    await tap('card-editor-save-button')

    expect(square).toBeInvalid()
    expect(screen.getByTestId('card-editor-square-1')).toBeValid()
    expect(screen.getByTestId('card-editor-errors')).toHaveTextContent(
      'Column B takes 1 to 15: B row 1',
    )
    expect(loadState().state).toEqual(threeCards())
  })

  it('FR1.4 deletes a card only after confirmation', async () => {
    const { tap } = openApp(threeCards())
    await tap('card-2-delete-button')
    await tap('confirm-dialog-cancel-button')
    expect(screen.getByTestId('card-2')).toBeInTheDocument()

    await tap('card-2-delete-button')
    await tap('confirm-dialog-confirm-button')
    expect(cardOrder()).toEqual(['Card 1', 'Card 3'])
  })
})

describe('card number', () => {
  async function typeNumber({ user }: ReturnType<typeof openApp>, text: string) {
    const input = screen.getByTestId('card-editor-number-input')
    await user.clear(input)
    await user.type(input, text)
  }

  it('FR1.1 FR1.5 shows a new number everywhere and keeps the BINGO without asking', async () => {
    const app = openApp(threeCards({ drawn: TOP_ROW }))
    await app.tap('card-2-edit-button')
    await typeNumber(app, '27')
    await app.tap('card-editor-save-button')

    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
    expect(announcement()).toHaveTextContent('BINGO! Cards 27 and 3 win')
    expect(cardOrder()).toEqual(['Card 27 BINGO', 'Card 3 BINGO', 'Card 1'])
    expect(screen.getByTestId('card-27')).toHaveFocus()
    expect(loadState().state.drawn).toEqual(TOP_ROW)

    await app.tap('card-27-edit-button')
    expect(screen.getByRole('heading', { name: 'Edit card 27' })).toBeVisible()
  })

  it('FR1.3 refuses a taken number, names it and keeps the entries', async () => {
    const app = openApp(threeCards())
    await app.tap('card-1-edit-button')
    await typeNumber(app, '3')
    await app.tap('card-editor-save-button')

    expect(screen.getByTestId('card-editor-errors')).toHaveTextContent(
      'Another card already has number 3.',
    )
    expect(screen.getByTestId('card-editor-number-input')).toHaveValue('3')
    expect(screen.getByTestId('card-editor-square-0')).toHaveValue('7')
    expect(loadState().state).toEqual(threeCards())
  })

  it('FR1.2 FR1.5 adds a card with a typed number, asking first after a BINGO', async () => {
    const app = openApp(threeCards({ drawn: TOP_ROW }))
    await app.tap('card-list-add-button')
    expect(screen.getByTestId('card-editor-number-input')).toHaveValue('4')
    await typeNumber(app, '27')
    for (const [square, number] of cardNumbers().entries()) {
      if (number === null) continue
      await app.user.type(screen.getByTestId(`card-editor-square-${square}`), String(number))
    }
    await app.tap('card-editor-save-button')
    expect(screen.getByRole('heading', { name: 'Add card 27?' })).toBeVisible()
    await app.tap('confirm-dialog-confirm-button')

    expect(cardOrder()).toEqual(['Card 1', 'Card 2', 'Card 3', 'Card 27'])
    expect(loadState().state).toMatchObject({ nextCardId: 28, drawn: [] })
  })

  it('FR1.5 still asks when the squares change together with the number', async () => {
    const app = openApp(threeCards({ drawn: TOP_ROW }))
    await app.tap('card-2-edit-button')
    await typeNumber(app, '27')
    const square = screen.getByTestId('card-editor-square-0')
    await app.user.clear(square)
    await app.user.type(square, '15')
    await app.tap('card-editor-save-button')
    expect(screen.getByRole('heading', { name: 'Change card 2?' })).toBeVisible()
    expect(loadState().state).toEqual(threeCards({ drawn: TOP_ROW }))

    await app.tap('confirm-dialog-confirm-button')
    expect(announcement()).toBeEmptyDOMElement()
    expect(screen.getByTestId('card-27')).toHaveFocus()
  })
})

describe('way to win', () => {
  it('FR2.1 FR2.5 uses a drawn shape, and asks for a square besides the centre', async () => {
    const { tap } = openApp(threeCards())
    await tap('match-panel-change-rule-button')
    await tap('rule-picker-custom-option')
    await tap('rule-picker-square-12')
    await tap('rule-picker-save-button')
    expect(screen.getByTestId('rule-picker-problem')).toHaveTextContent('besides the centre')

    await tap('rule-picker-square-0')
    await tap('rule-picker-save-button')
    expect(screen.getByTestId('match-panel-rule')).toHaveTextContent('Your own shape')
    expect(loadState().state.rule).toEqual({ kind: 'custom', squares: [0, 12] })
  })

  it('FR2.6 uses a typed number of hits, and refuses one out of range', async () => {
    const { user, tap } = openApp(threeCards())
    await tap('match-panel-change-rule-button')
    await tap('rule-picker-hits-option')
    await user.type(screen.getByTestId('rule-picker-hits-input'), '25')
    await tap('rule-picker-save-button')
    expect(screen.getByTestId('rule-picker-problem')).toHaveTextContent('from 1 to 24')

    await user.clear(screen.getByTestId('rule-picker-hits-input'))
    await user.type(screen.getByTestId('rule-picker-hits-input'), '6')
    await tap('rule-picker-save-button')
    expect(screen.getByTestId('match-panel-rule')).toHaveTextContent('6 hits')
  })
})

describe('match', () => {
  it('FR3.2 FR3.3 lists entered numbers and explains a refused one', async () => {
    const { enter } = openApp(threeCards())
    await enter(40)
    await enter(2)
    await enter(40)

    expect(drawnNumbers()).toEqual([2, 40])
    expect(screen.getByTestId('match-panel-problem')).toHaveTextContent('40 was already entered')
  })

  it('FR4.1 FR4.2 FR4.4 announces every winner, lists them first and highlights them', async () => {
    const { enter } = openApp(threeCards({ drawn: [2, ...TOP_ROW.slice(0, 4)] }))
    expect(announcement()).toBeEmptyDOMElement()

    await enter(61)

    expect(announcement()).toHaveTextContent('BINGO! Cards 2 and 3 win')
    expect(cardOrder()).toEqual(['Card 2 BINGO', 'Card 3 BINGO', 'Card 1'])
    for (const square of [0, 1, 2, 3, 4]) {
      expect(screen.getByTestId(`card-2-square-${square}`)).toHaveClass('marked', 'winning')
    }
    // 2 is marked on card 2 without being part of the winning row.
    expect(screen.getByTestId('card-2-square-5')).toHaveClass('marked')
    expect(screen.getByTestId('card-2-square-5')).not.toHaveClass('winning')
    expect(screen.getByTestId('match-panel-number-input')).toBeDisabled()
  })

  it('FR3.4 withdraws the BINGO when a mistaken number is removed', async () => {
    const { tap } = openApp(threeCards({ drawn: TOP_ROW }))
    await tap('drawn-number-61-remove-button')

    expect(announcement()).toBeEmptyDOMElement()
    expect(screen.getByTestId('match-panel-number-input')).toBeEnabled()
    expect(cardOrder()).toEqual(['Card 1', 'Card 2', 'Card 3'])
  })

  it('FR3.5 locks cards and the way to win during a match', async () => {
    const { enter } = openApp(threeCards())
    const controls = [
      'card-list-add-button',
      'card-1-edit-button',
      'card-1-delete-button',
      'match-panel-change-rule-button',
    ]
    for (const control of controls) expect(screen.getByTestId(control)).toBeEnabled()
    await enter(75)
    for (const control of controls) expect(screen.getByTestId(control)).toBeDisabled()
  })

  it('FR3.5 asks before a card or rule change discards a finished match', async () => {
    const { tap } = openApp(threeCards({ drawn: TOP_ROW }))
    await tap('match-panel-change-rule-button')
    await tap('rule-picker-full-option')
    await tap('rule-picker-save-button')
    await tap('confirm-dialog-cancel-button')
    expect(loadState().state).toEqual(threeCards({ drawn: TOP_ROW }))

    await tap('rule-picker-save-button')
    await tap('confirm-dialog-confirm-button')
    expect(announcement()).toBeEmptyDOMElement()
    expect(loadState().state).toEqual(threeCards({ rule: { kind: 'full' } }))
  })
})

describe('new match', () => {
  it('FR5.1 FR5.2 clears the numbers and keeps the cards and the way to win', async () => {
    const finished = threeCards({ rule: { kind: 'hits', count: 5 }, drawn: TOP_ROW })
    const { tap } = openApp(finished)
    await tap('match-panel-new-match-button')

    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
    expect(drawnNumbers()).toEqual([])
    expect(cardOrder()).toEqual(['Card 1', 'Card 2', 'Card 3'])
    expect(screen.getByTestId('match-panel-rule')).toHaveTextContent('5 hits')
  })

  it('FR5.3 asks first while a match is in progress', async () => {
    const { tap } = openApp(threeCards({ drawn: [40] }))
    await tap('match-panel-new-match-button')
    await tap('confirm-dialog-cancel-button')
    expect(drawnNumbers()).toEqual([40])

    await tap('match-panel-new-match-button')
    await tap('confirm-dialog-confirm-button')
    expect(drawnNumbers()).toEqual([])
  })
})

describe('saving', () => {
  it('NFR2 shows the same cards, way to win and match after a reload', async () => {
    const { enter, reload } = openApp(threeCards({ rule: { kind: 'shape', shape: 'corners' } }))
    await enter(40)
    await enter(7)
    reload()

    expect(drawnNumbers()).toEqual([7, 40])
    expect(cardOrder()).toEqual(['Card 1', 'Card 2', 'Card 3'])
    expect(screen.getByTestId('match-panel-rule')).toHaveTextContent('Four corners')
  })

  it('NFR2 says when saving fails, until it works again', async () => {
    const { enter } = openApp(threeCards())
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    await enter(40)
    expect(screen.getByTestId('app-save-problem')).toHaveTextContent('could not be saved')
    expect(drawnNumbers()).toEqual([40])

    setItem.mockRestore()
    await enter(41)
    expect(screen.getByTestId('app-save-problem')).toBeEmptyDOMElement()
    expect(loadState().state.drawn).toEqual([40, 41])
  })

  it('NFR2 says when saved data cannot be read, and leaves it in place', () => {
    localStorage.setItem(STORAGE_KEY, 'not readable')
    openApp()
    expect(screen.getByTestId('app-load-problem')).toHaveTextContent('could not be read')
    expect(localStorage.getItem(STORAGE_KEY)).toBe('not readable')
  })
})
