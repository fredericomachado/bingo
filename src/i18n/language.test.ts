import { afterEach, describe, expect, it, vi } from 'vitest'
import { LANGUAGE_KEY, loadLanguage, pickLanguage, saveLanguage, startLanguage } from './language'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('languages: choice', () => {
  it.each([
    ['Mexican Spanish', ['es-MX'], 'es'],
    ['European Portuguese', ['pt-PT'], 'pt-BR'],
    ['a language without a region', ['fr'], 'fr'],
    ['a first language the app does not have', ['de-DE', 'fr-CA', 'en-US'], 'fr'],
    ['no language the app has', ['de-DE', 'ja'], 'en'],
    ['no languages', [], 'en'],
  ])('FR1.2 follows a phone set to %s', (_name, preferred, expected) => {
    expect(startLanguage(preferred)).toBe(expected)
  })

  it('FR1.2 does not take a longer code for one of its languages', () => {
    // "fil" is Filipino and "est" is Estonian.
    expect(pickLanguage(['fil-PH', 'est'])).toBe('en')
  })

  it("FR1.5 remembers the choice, whatever the phone's language is", () => {
    saveLanguage('pt-BR')
    expect(startLanguage(['fr-FR'])).toBe('pt-BR')
  })

  it.each(['', 'de', 'pt', '{"language":"es"}'])(
    'NFR1 follows the phone when the saved language is "%s"',
    (saved) => {
      localStorage.setItem(LANGUAGE_KEY, saved)
      expect(startLanguage(['fr-FR'])).toBe('fr')
    },
  )

  it('NFR4 logs blocked storage and carries on', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const block = () => {
      throw new DOMException('Access denied', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(block)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(block)

    expect(() => saveLanguage('es')).not.toThrow()
    expect(loadLanguage()).toBeNull()
    expect(startLanguage(['fr-FR'])).toBe('fr')
    expect(log).toHaveBeenCalledTimes(3)
  })
})
