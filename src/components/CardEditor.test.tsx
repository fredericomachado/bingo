import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addCard, createInitialState } from '../domain/match'
import type { Card } from '../domain/types'
import { openCamera } from '../scan/camera'
import { openReader } from '../scan/reader'
import { cardNumbers } from '../test-helpers'
import { CardEditor } from './CardEditor'

vi.mock('../scan/camera')
vi.mock('../scan/reader')

const PAPER_CARD = cardNumbers({}, 3)

/** Stands in for a scan that reads these numbers, and is unsure of the given squares. */
function prepareScan(numbers: (number | null)[], unsure: number[] = []) {
  const readings = numbers.map((number, square) => ({
    text: number?.toString() ?? '',
    confidence: unsure.includes(square) ? 20 : 95,
  }))
  vi.mocked(openReader).mockReturnValue({
    read: async () => ({ ok: true, readings }),
    close: () => {},
  })
}

beforeEach(() => {
  const picture = { width: 1, height: 1, data: new Uint8Array(1) }
  vi.mocked(openCamera).mockResolvedValue({
    ok: true,
    camera: { show: () => {}, takePicture: () => picture, stop: () => {} },
  })
  prepareScan(PAPER_CARD)
})

function openEditor(card: Card | null = null) {
  const user = userEvent.setup()
  // The real card rules decide whether a card is accepted.
  const onSave = vi.fn((numbers: (number | null)[], newId: number | null) => {
    const result = addCard(createInitialState(), numbers, newId)
    return result.ok ? null : result
  })
  render(<CardEditor card={card} cardId={card?.id ?? 1} onSave={onSave} onCancel={() => {}} />)
  const tap = (testId: string) => user.click(screen.getByTestId(testId))
  return {
    user,
    onSave,
    tap,
    scan: async () => {
      await tap('card-editor-scan-button')
      await vi.waitFor(() => expect(openReader).toHaveBeenCalled())
      fireEvent.loadedData(screen.getByTestId('card-scanner-video'))
      await tap('card-scanner-take-button')
      await screen.findByTestId('card-editor')
    },
  }
}

const square = (index: number) => screen.getByTestId(`card-editor-square-${index}`)
const check = () => screen.getByTestId('card-editor-check')

describe('scanning a card', () => {
  it.each([
    ['a new card', null],
    ['a saved card', { id: 4, numbers: cardNumbers() }],
  ])('FR6.1 FR6.4 fills in %s and saves only on Save card', async (_, card) => {
    const { scan, tap, onSave } = openEditor(card)
    await scan()
    expect(square(0)).toHaveValue('4')
    expect(square(24)).toHaveValue('68')
    expect(check()).toHaveFocus()
    expect(onSave).not.toHaveBeenCalled()
    await tap('card-editor-save-button')
    expect(onSave).toHaveBeenCalledExactlyOnceWith(PAPER_CARD, card?.id ?? 1, true)
  })

  it('FR6.2 keeps the typed numbers when the scan is cancelled', async () => {
    const { user, tap } = openEditor()
    await user.type(square(0), '7')
    await tap('card-editor-scan-button')
    await tap('card-scanner-cancel-button')
    expect(square(0)).toHaveValue('7')
    expect(screen.queryByTestId('card-editor-check')).toBeNull()
    expect(screen.getByTestId('card-editor-scan-button')).toHaveFocus()
  })
})

describe('card number', () => {
  const numberInput = () => screen.getByRole('textbox', { name: 'Card number' })

  it('FR1.1 FR1.2 NFR2 has a labelled field with the current number and a number keypad', () => {
    openEditor({ id: 4, numbers: cardNumbers() })
    expect(numberInput()).toHaveValue('4')
    expect(numberInput()).toHaveAttribute('inputmode', 'numeric')
    expect(numberInput()).toBeValid()
    expect(numberInput()).not.toHaveAccessibleDescription()
  })

  it.each(['', 'A7', '2.5', '0', '1000000'])(
    'FR1.4 NFR2 refuses "%s" and describes the problem on the field',
    async (text) => {
      const { user, tap } = openEditor({ id: 4, numbers: cardNumbers() })
      await user.clear(numberInput())
      if (text) await user.type(numberInput(), text)
      await tap('card-editor-save-button')

      expect(numberInput()).toBeInvalid()
      expect(numberInput()).toHaveValue(text)
      expect(numberInput()).toHaveAccessibleDescription(
        /Correct the card number\..*Card number: Type a whole number from 1 to 999999\./,
      )
      expect(screen.getByRole('alert')).toHaveTextContent('from 1 to 999999')
      expect(square(0)).toBeValid()
    },
  )

  it('FR1.2 keeps the typed number when a card is scanned', async () => {
    const { user, scan, tap, onSave } = openEditor()
    await user.clear(numberInput())
    await user.type(numberInput(), '0027')
    await scan()
    expect(numberInput()).toHaveValue('0027')
    await tap('card-editor-save-button')
    expect(onSave).toHaveBeenCalledExactlyOnceWith(PAPER_CARD, 27, true)
  })
})

describe('analytics: how a card was filled in', () => {
  it('FR2.2 says that a card was not scanned when a scan was cancelled', async () => {
    const card = { id: 4, numbers: cardNumbers() }
    const { tap, onSave } = openEditor(card)
    await tap('card-editor-scan-button')
    await tap('card-scanner-cancel-button')
    await tap('card-editor-save-button')
    expect(onSave).toHaveBeenCalledExactlyOnceWith(card.numbers, 4, false)
  })
})

describe('checking the scanned numbers', () => {
  it('FR7.5 marks the unsure squares, says how many and asks to compare the rest', async () => {
    prepareScan(PAPER_CARD, [0, 1])
    const { scan } = openEditor()
    await scan()
    expect(check()).toHaveTextContent('Check the 2 yellow squares, then compare the rest')
    expect(square(0)).toHaveClass('unsure')
    expect(square(0)).toHaveAccessibleDescription('Needs a check')
    expect(square(2)).not.toHaveClass('unsure')
    expect(square(2)).not.toHaveAccessibleDescription()
  })

  it('FR7.3 lets any square be changed, and clears the yellow of a changed one', async () => {
    prepareScan(PAPER_CARD, [0, 1])
    const { scan, user } = openEditor()
    await scan()
    await user.clear(square(0))
    await user.type(square(0), '9')
    await user.type(square(2), '1')
    expect(square(0)).toHaveValue('9')
    expect(square(0)).not.toHaveClass('unsure')
    expect(square(1)).toHaveClass('unsure')
    expect(square(2)).toHaveValue('341')
    expect(check()).toHaveTextContent('Check the 1 yellow square,')
  })

  it('FR7.4 saves a valid card although squares are still yellow', async () => {
    prepareScan(PAPER_CARD, [0, 1])
    const { scan, tap, onSave } = openEditor()
    await scan()
    await tap('card-editor-save-button')
    expect(onSave).toHaveReturnedWith(null)
  })

  it('FR7.4 shows a refused square in red instead of yellow', async () => {
    prepareScan([99, ...PAPER_CARD.slice(1)], [1])
    const { scan, tap } = openEditor()
    await scan()
    expect(square(0)).toHaveClass('unsure')
    await tap('card-editor-save-button')
    expect(square(0)).toBeInvalid()
    expect(square(0)).not.toHaveClass('unsure')
    expect(square(0)).toHaveAccessibleDescription(/Column B takes 1 to 15/)
    expect(square(1)).toHaveClass('unsure')
    expect(check()).toHaveTextContent('Check the 1 yellow square,')
  })
})
