import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Analytics } from './analytics/analytics'
import { CONSENT_KEY, loadConsent, saveConsent } from './analytics/consent'
import { App } from './App'
import { createInitialState } from './domain/match'
import type { AppState } from './domain/types'
import { LANGUAGE_KEY } from './i18n/language'
import { LanguageProvider } from './i18n/LanguageProvider'
import { openCamera } from './scan/camera'
import { openReader } from './scan/reader'
import { loadState, saveState, STORAGE_KEY } from './storage/storage'
import { cardNumbers } from './test-helpers'

vi.mock('./scan/camera')
vi.mock('./scan/reader')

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
function openApp(state?: AppState, analytics?: Analytics) {
  if (state) saveState(state)
  const user = userEvent.setup()
  const app = (
    <LanguageProvider>
      <App analytics={analytics} />
    </LanguageProvider>
  )
  const { unmount } = render(app)
  return {
    user,
    tap: (testId: string) => user.click(screen.getByTestId(testId)),
    enter: (number: number | string) =>
      user.type(screen.getByTestId('match-panel-number-input'), `${number}{Enter}`),
    reload: () => {
      unmount()
      render(app)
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

describe('analytics', () => {
  /** Opens the app as on the published site, with counting that only takes notes. */
  function openLiveApp(state?: AppState) {
    const analytics = { isAvailable: true, start: vi.fn(), stop: vi.fn(), count: vi.fn() }
    const app = openApp(state, analytics)
    return { ...app, analytics, countedActions: () => analytics.count.mock.calls.flat() }
  }

  type LiveApp = ReturnType<typeof openLiveApp>

  const banner = () => screen.queryByTestId('consent-banner')

  async function typeNewCard({ user, tap }: LiveApp) {
    await tap('card-list-add-button')
    for (const [square, number] of cardNumbers().entries()) {
      if (number === null) continue
      await user.type(screen.getByTestId(`card-editor-square-${square}`), String(number))
    }
    await tap('card-editor-save-button')
  }

  it.each([
    ['accept', 'accepted', 'start', 'stop'],
    ['refuse', 'refused', 'stop', 'start'],
  ] as const)(
    'FR1.1 FR1.3 asks until the visitor taps %s, and not again after a reload',
    async (button, choice, called, notCalled) => {
      const { tap, reload, analytics } = openLiveApp()
      expect(banner()).toBeVisible()
      expect(analytics.start).not.toHaveBeenCalled()

      await tap(`consent-banner-${button}-button`)
      expect(banner()).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Bingo Cards' })).toHaveFocus()
      expect(loadConsent()?.choice).toBe(choice)
      expect(analytics[called]).toHaveBeenCalledOnce()

      reload()
      expect(banner()).not.toBeInTheDocument()
      expect(analytics[called]).toHaveBeenCalledTimes(2)
      expect(analytics[notCalled]).not.toHaveBeenCalled()
    },
  )

  it('FR1.5 plays a match while the banner is showing', async () => {
    const { enter } = openLiveApp(threeCards({ drawn: TOP_ROW.slice(0, 4) }))
    await enter(61)
    expect(announcement()).toHaveTextContent('BINGO! Cards 2 and 3 win')
    expect(banner()).toBeVisible()
  })

  it('FR1.4 FR3.1 changes the choice on the privacy page, and goes back to where it was', async () => {
    saveConsent('accepted')
    const { tap, analytics } = openLiveApp()
    await tap('app-privacy-button')
    expect(screen.getByRole('status')).toHaveTextContent('You accepted')

    await tap('privacy-page-refuse-button')
    expect(screen.getByRole('status')).toHaveTextContent('You refused')
    expect(loadConsent()?.choice).toBe('refused')
    expect(analytics.stop).toHaveBeenCalledOnce()

    await tap('privacy-page-back-button')
    expect(screen.getByTestId('app-privacy-button')).toHaveFocus()
  })

  it('FR1.1 FR3.1 opens the privacy page from the banner without choosing', async () => {
    const { tap } = openLiveApp()
    await tap('consent-banner-privacy-button')
    await tap('privacy-page-back-button')
    expect(screen.getByTestId('consent-banner-privacy-button')).toHaveFocus()

    await tap('consent-banner-privacy-button')
    await tap('privacy-page-accept-button')
    await tap('privacy-page-back-button')
    expect(banner()).not.toBeInTheDocument()
    expect(screen.getByTestId('app-privacy-button')).toHaveFocus()
  })

  it('FR1.4 stops counting here when the visitor refuses in another tab', () => {
    saveConsent('accepted')
    const { analytics } = openLiveApp()
    saveConsent('refused')
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: CONSENT_KEY }))
    })
    expect(analytics.stop).toHaveBeenCalledOnce()
  })

  it('FR2.2 counts a typed card once, when it is saved, and not an edited one', async () => {
    const app = openLiveApp(threeCards({ drawn: TOP_ROW }))
    await typeNewCard(app)
    await app.tap('confirm-dialog-cancel-button')
    expect(app.countedActions()).toEqual([])

    await app.tap('card-editor-save-button')
    await app.tap('confirm-dialog-confirm-button')
    expect(app.countedActions()).toEqual(['card_typed'])

    await app.tap('card-1-edit-button')
    await app.tap('card-editor-save-button')
    expect(app.countedActions()).toEqual(['card_typed'])
  })

  it('FR2.2 counts a scanned card as scanned', async () => {
    const picture = { width: 1, height: 1, data: new Uint8Array(1) }
    vi.mocked(openCamera).mockResolvedValue({
      ok: true,
      camera: { show: () => {}, takePicture: () => picture, stop: () => {} },
    })
    const readings = cardNumbers().map((number) => ({
      text: number?.toString() ?? '',
      confidence: 95,
    }))
    vi.mocked(openReader).mockReturnValue({
      read: async () => ({ ok: true, readings }),
      close: () => {},
    })

    const { tap, countedActions } = openLiveApp()
    await tap('card-list-add-button')
    await tap('card-editor-scan-button')
    await vi.waitFor(() => expect(openReader).toHaveBeenCalled())
    fireEvent.loadedData(screen.getByTestId('card-scanner-video'))
    await tap('card-scanner-take-button')
    await screen.findByTestId('card-editor')
    expect(countedActions()).toEqual([])
    await tap('card-editor-save-button')
    expect(countedActions()).toEqual(['card_scanned'])
  })

  it('FR2.2 FR2.3 counts a match and its BINGO once, also after corrections', async () => {
    const { tap, enter, countedActions } = openLiveApp(threeCards())
    await enter(1)
    await tap('drawn-number-1-remove-button')
    for (const number of TOP_ROW) await enter(number)
    await tap('drawn-number-61-remove-button')
    await enter(61)
    expect(countedActions()).toEqual(['match_started', 'bingo'])

    await tap('match-panel-new-match-button')
    await enter(40)
    expect(countedActions()).toEqual(['match_started', 'bingo', 'match_started'])
  })

  it.each([
    ['in progress', [40], []],
    ['already won', TOP_ROW, []],
    ['one number from a BINGO', TOP_ROW.slice(0, 4), ['bingo']],
  ])('FR2.2 does not count again a match %s when the app opens', async (_name, drawn, expected) => {
    const { tap, enter, countedActions } = openLiveApp(threeCards({ drawn }))
    const last = drawn.length === 4 ? 61 : drawn[drawn.length - 1]
    if (drawn.length !== 4) await tap(`drawn-number-${last}-remove-button`)
    await enter(last)
    expect(countedActions()).toEqual(expected)
  })

  it('FR2.4 shows no banner and no privacy link where counting is unavailable', () => {
    openApp()
    expect(screen.getByTestId('match-panel')).toBeVisible()
    expect(banner()).not.toBeInTheDocument()
    expect(screen.queryByTestId('app-privacy-button')).not.toBeInTheDocument()
  })
})

describe('languages', () => {
  const menu = () => screen.getByTestId('language-menu-select')

  function setPhone(...languages: string[]) {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
  }

  it('FR1.2 FR2.2 FR2.3 opens in the language of the phone', () => {
    setPhone('de-DE', 'pt-PT', 'en-US')
    openApp(threeCards())
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cartelas de Bingo')
    expect(document.title).toBe('Cartelas de Bingo')
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(menu()).toHaveValue('pt-BR')
    expect(screen.getByTestId('card-1-edit-button')).toHaveAccessibleName('Editar cartela 1')
  })

  it('FR1.4 FR2.3 changes every text at once and keeps the cards and the match', async () => {
    const { user, enter } = openApp(threeCards())
    await enter(40)
    await enter(40)
    expect(screen.getByTestId('match-panel-problem')).toHaveTextContent('40 was already entered')

    await user.selectOptions(menu(), 'Español')
    expect(screen.getByTestId('match-panel-problem')).toHaveTextContent(
      'El 40 ya está anotado en esta partida.',
    )
    expect(screen.getByTestId('match-panel-rule')).toHaveTextContent('Línea horizontal')
    expect(document.title).toBe('Cartones de bingo')
    expect(document.documentElement.lang).toBe('es')
    expect(drawnNumbers()).toEqual([40])
    expect(loadState().state).toEqual(threeCards({ drawn: [40] }))
  })

  it('FR1.4 translates the problems with saved data that are already showing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem(STORAGE_KEY, 'not readable')
    const { user, tap } = openApp()
    await tap('match-panel-change-rule-button')
    await tap('rule-picker-full-option')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    await tap('rule-picker-save-button')
    expect(screen.getByTestId('app-save-problem')).toHaveTextContent('could not be saved')

    await user.selectOptions(menu(), 'Français')
    expect(screen.getByTestId('app-load-problem')).toHaveTextContent('n’ont pas pu être lues')
    expect(screen.getByTestId('app-save-problem')).toHaveTextContent(
      'n’ont pas pu être enregistrées',
    )
  })

  it("FR1.5 keeps the choice after a reload, whatever the phone's language is", async () => {
    setPhone('es-MX')
    const { user, reload } = openApp(threeCards())
    await user.selectOptions(menu(), 'Français')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('fr')
    reload()
    expect(menu()).toHaveValue('fr')
    expect(document.documentElement.lang).toBe('fr')
  })

  it('NFR1 ignores a damaged choice and leaves the cards as they are', () => {
    localStorage.setItem(LANGUAGE_KEY, 'not a language')
    setPhone('fr-CA')
    openApp(threeCards({ drawn: [40] }))
    expect(menu()).toHaveValue('fr')
    expect(drawnNumbers()).toEqual([40])
    expect(loadState()).toEqual({ state: threeCards({ drawn: [40] }), problem: null })
  })

  it('FR1.3 has the menu on the main screen only', async () => {
    const { tap } = openApp(threeCards())
    expect(menu()).toBeVisible()
    for (const [open, close] of [
      ['card-list-add-button', 'card-editor-cancel-button'],
      ['match-panel-change-rule-button', 'rule-picker-cancel-button'],
    ]) {
      await tap(open)
      expect(screen.queryByTestId('language-menu-select')).not.toBeInTheDocument()
      await tap(close)
      expect(menu()).toBeVisible()
    }
  })

  it('FR2.1 FR2.4 explains a refused card in French', async () => {
    setPhone('fr-FR')
    const { user, tap } = openApp(threeCards())
    await tap('card-1-edit-button')
    for (const [testId, text] of [
      ['card-editor-number-input', '3'],
      ['card-editor-square-0', '16'],
      ['card-editor-square-1', '15'],
    ]) {
      await user.clear(screen.getByTestId(testId))
      await user.type(screen.getByTestId(testId), text)
    }
    await tap('card-editor-save-button')

    const lines = within(screen.getByTestId('card-editor-errors')).getAllByRole('listitem')
    expect(lines.map((line) => line.textContent)).toEqual([
      'Numéro de la carte\u00a0: Une autre carte porte déjà le numéro 3.',
      'La colonne B va de 1 à 15\u00a0: B ligne 1',
      'La colonne I va de 16 à 30\u00a0: I ligne 1',
    ])
    expect(screen.getByTestId('card-editor-square-0')).toHaveAccessibleName('B ligne 1')
  })

  it('FR2.4 FR2.5 announces a BINGO with two winners in Portuguese', async () => {
    setPhone('pt-BR')
    const { enter } = openApp(threeCards({ drawn: TOP_ROW.slice(0, 4) }))
    await enter(61)
    expect(announcement()).toHaveTextContent('BINGO! As cartelas 2 e 3 ganharam')
  })

  it('FR2.1 asks in Spanish before a finished match is cleared', async () => {
    setPhone('es')
    const { tap } = openApp(threeCards({ drawn: TOP_ROW }))
    await tap('card-2-delete-button')
    const dialog = screen.getByRole('alertdialog', { name: '¿Borrar el cartón 2?' })
    expect(dialog).toHaveAccessibleDescription(
      'El cartón no se podrá recuperar. Esto borra el BINGO y los números anotados, y empieza una nueva partida.',
    )
    expect(within(dialog).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Cancelar',
      'Borrar cartón',
    ])
  })

  it('FR2.3 sets the language and the title before counting visits starts', () => {
    setPhone('fr-FR')
    saveConsent('accepted')
    document.title = 'Bingo Cards'
    const seen: string[] = []
    const start = () => seen.push(document.title, document.documentElement.lang)
    openApp(undefined, { isAvailable: true, start, stop: () => {}, count: () => {} })
    expect(seen).toEqual(['Cartes de bingo', 'fr'])
  })
})
