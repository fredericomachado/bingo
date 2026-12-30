import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ConsentChoice } from '../analytics/consent'
import { PrivacyPage } from './PrivacyPage'

function openPage(choice: ConsentChoice | null = null) {
  const onChoose = vi.fn()
  const onBack = vi.fn()
  render(<PrivacyPage choice={choice} onChoose={onChoose} onBack={onBack} />)
  return { user: userEvent.setup(), onChoose, onBack }
}

describe('analytics: privacy page', () => {
  it('FR3.1 says what is counted, with which cookies, and what stays on the phone', () => {
    openPage()
    expect(screen.getByRole('heading', { name: 'Privacy' })).toHaveFocus()

    const page = screen.getByTestId('privacy-page')
    for (const text of [
      /uses Google Analytics to count/,
      /Opening the app/,
      /Adding a card, by typing or by scanning/,
      /Starting a match/,
      /Getting a BINGO/,
      /two cookies in this browser for up to 1 year/,
      /_ga tells one browser from another/,
      /cards, the drawn numbers and the pictures you take are never sent/,
      /change your choice here at any time/,
    ]) {
      expect(page).toHaveTextContent(text)
    }

    const link = screen.getByRole('link', { name: /How Google uses this data/ })
    expect(link).toHaveAttribute('href', 'https://policies.google.com/technologies/partner-sites')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it.each<[ConsentChoice | null, string]>([
    [null, 'You have not chosen yet'],
    ['accepted', 'You accepted'],
    ['refused', 'You refused'],
  ])('FR1.4 announces the current choice, %s', (choice, text) => {
    openPage(choice)
    expect(screen.getByRole('status')).toHaveTextContent(text)
  })

  it('FR1.4 offers both choices and the way back', async () => {
    const { user, onChoose, onBack } = openPage('accepted')
    await user.click(screen.getByRole('button', { name: 'Refuse' }))
    await user.click(screen.getByRole('button', { name: 'Accept' }))
    expect(onChoose.mock.calls).toEqual([['refused'], ['accepted']])

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
  })
})
