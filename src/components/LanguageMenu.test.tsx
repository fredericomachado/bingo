import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadLanguage } from '../i18n/language'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { LanguageMenu } from './LanguageMenu'

function openMenu() {
  render(
    <LanguageProvider>
      <LanguageMenu />
    </LanguageProvider>,
  )
  return { user: userEvent.setup(), menu: screen.getByRole('combobox', { name: 'Language' }) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('languages: menu', () => {
  it('FR1.1 FR1.3 FR2.2 names each language in itself and says which language that is', () => {
    const { menu } = openMenu()
    const options = within(menu).getAllByRole('option')
    expect(options.map((option) => [option.textContent, option.lang])).toEqual([
      ['English', 'en'],
      ['Português', 'pt-BR'],
      ['Español', 'es'],
      ['Français', 'fr'],
    ])
    expect(menu).toHaveValue('en')
  })

  it('NFR5 is reached with the keyboard and keeps its focus and a translated label', async () => {
    const { user, menu } = openMenu()
    await user.tab()
    expect(menu).toHaveFocus()

    await user.selectOptions(menu, 'Français')
    expect(screen.getByRole('combobox', { name: 'Langue' })).toHaveFocus()
    expect(loadLanguage()).toBe('fr')
  })

  it('NFR4 changes the language although the choice cannot be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    const { user, menu } = openMenu()
    await user.selectOptions(menu, 'Español')
    expect(screen.getByRole('combobox', { name: 'Idioma' })).toHaveValue('es')
    expect(loadLanguage()).toBeNull()
  })
})
