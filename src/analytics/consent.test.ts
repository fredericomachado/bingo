import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONSENT_KEY, loadConsent, saveConsent } from './consent'

describe('analytics: saved choice', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('FR1.3 keeps the latest choice with its date', () => {
    expect(loadConsent()).toBeNull()

    vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') })
    saveConsent('accepted')
    expect(loadConsent()).toEqual({ choice: 'accepted', chosenAt: '2026-12-30T10:00:00.000Z' })

    vi.setSystemTime(new Date('2026-12-31T10:00:00Z'))
    saveConsent('refused')
    expect(loadConsent()).toEqual({ choice: 'refused', chosenAt: '2026-12-31T10:00:00.000Z' })
    expect(console.error).not.toHaveBeenCalled()
  })

  it.each([
    ['text that is not JSON', '{"choice":'],
    ['another kind of data', 'null'],
    ['an unknown choice', '{"choice":"maybe","chosenAt":"2026-12-30T10:00:00.000Z"}'],
    ['a choice without a date', '{"choice":"accepted"}'],
    ['a wrong date', '{"choice":"accepted","chosenAt":"yesterday"}'],
  ])('FR1.3 treats %s as not chosen yet', (_name, text) => {
    localStorage.setItem(CONSENT_KEY, text)
    expect(loadConsent()).toBeNull()
  })

  it('FR1.3 logs blocked storage without throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError')
    })
    expect(loadConsent()).toBeNull()
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('FR1.4 does not keep an earlier "accepted" when a refusal cannot be saved', () => {
    saveConsent('accepted')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full', 'QuotaExceededError')
    })
    saveConsent('refused')
    expect(loadConsent()).toBeNull()
    expect(console.error).toHaveBeenCalledOnce()
  })
})
