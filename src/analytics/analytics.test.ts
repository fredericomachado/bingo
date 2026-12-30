import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAnalytics } from './analytics'

const LIVE_SITE = { origin: 'https://fredericomachado.github.io', measurementId: 'G-TEST123' }

const scripts = () => [...document.querySelectorAll('script')]

/** The commands in Google's queue. Each must be an `arguments` object, not an array. */
function commands(): unknown[][] {
  const queue = window.dataLayer ?? []
  expect(queue.map((entry) => Object.prototype.toString.call(entry))).toEqual(
    queue.map(() => '[object Arguments]'),
  )
  return queue.map((entry) => [...(entry as IArguments)])
}

const events = () => commands().filter(([command]) => command === 'event')

/** Stands in for the cookies Google's script sets. */
function setGoogleCookies() {
  document.cookie = '_ga=GA1.1.1.1; Path=/'
  document.cookie = '_ga_TEST123=GS2.1.1; Path=/'
}

afterEach(() => {
  vi.restoreAllMocks()
  for (const script of scripts()) script.remove()
  for (const name of ['_ga', '_ga_TEST123', 'other']) {
    document.cookie = `${name}=; Max-Age=0; Path=/`
  }
  delete window.dataLayer
  delete window['ga-disable-G-TEST123']
})

describe('analytics: counting', () => {
  it('FR1.2 adds nothing to the page before the visitor accepts', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.count('bingo')
    expect(analytics.isAvailable).toBe(true)
    expect(scripts()).toEqual([])
    expect(window.dataLayer).toBeUndefined()
    expect(document.cookie).toBe('')
  })

  it('FR1.2 adds nothing to the page after a refusal', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.stop()
    analytics.count('bingo')
    expect(scripts()).toEqual([])
    expect(window.dataLayer).toBeUndefined()
    expect(document.cookie).toBe('')
  })

  it('FR2.1 FR2.5 loads one script after the settings, with everything about ads off', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.start()
    analytics.start()

    expect(scripts().map((script) => script.src)).toEqual([
      'https://www.googletagmanager.com/gtm.js?id=G-TEST123',
    ])
    expect(commands()).toEqual([
      [
        'consent',
        'default',
        {
          analytics_storage: 'granted',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        },
      ],
      [
        'set',
        {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          cookie_domain: 'none',
          cookie_expires: 31_536_000,
          cookie_update: false,
        },
      ],
      ['js', expect.any(Date)],
    ])
  })

  it('FR2.2 FR2.3 sends an action as its name only', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.start()
    analytics.count('card_typed')
    analytics.count('bingo')
    expect(events()).toEqual([
      ['event', 'card_typed'],
      ['event', 'bingo'],
    ])
  })

  it.each([
    ['on a developer computer', { ...LIVE_SITE, origin: 'http://localhost:5173' }],
    ['on another site', { ...LIVE_SITE, origin: 'https://fredericomachado.github.io.example.com' }],
    ['without an ID', { ...LIVE_SITE, measurementId: undefined }],
    ['with an empty ID', { ...LIVE_SITE, measurementId: '' }],
    ['with a malformed ID', { ...LIVE_SITE, measurementId: 'G-TEST&x=1' }],
  ])('FR2.4 is unavailable and does nothing %s', (_name, settings) => {
    const analytics = createAnalytics(settings)
    analytics.start()
    analytics.count('bingo')
    analytics.stop()
    expect(analytics.isAvailable).toBe(false)
    expect(scripts()).toEqual([])
    expect(window.dataLayer).toBeUndefined()
  })

  it('FR1.4 stops sending and deletes only the analytics cookies when consent is withdrawn', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.start()
    setGoogleCookies()
    document.cookie = 'other=kept; Path=/'
    analytics.stop()
    analytics.count('bingo')

    expect(window['ga-disable-G-TEST123']).toBe(true)
    expect(commands().at(-1)).toEqual([
      'consent',
      'update',
      expect.objectContaining({ analytics_storage: 'denied', ad_storage: 'denied' }),
    ])
    expect(events()).toEqual([])
    expect(document.cookie).toBe('other=kept')
  })

  it('FR1.4 FR2.1 counts again after a second "Accept", without counting the visit twice', () => {
    const analytics = createAnalytics(LIVE_SITE)
    analytics.start()
    analytics.stop()
    analytics.start()
    analytics.count('bingo')

    expect(window['ga-disable-G-TEST123']).toBe(false)
    expect(scripts()).toHaveLength(1)
    expect(commands().filter(([command]) => command === 'js')).toHaveLength(1)
    expect(commands().slice(-2)).toEqual([
      ['consent', 'update', expect.objectContaining({ analytics_storage: 'granted' })],
      ['event', 'bingo'],
    ])
  })

  it('NFR1 only logs a script that does not load', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const analytics = createAnalytics(LIVE_SITE)
    analytics.start()
    scripts()[0].dispatchEvent(new Event('error'))
    expect(warn).toHaveBeenCalledOnce()
    expect(() => analytics.count('bingo')).not.toThrow()
  })

  it('NFR1 never throws into the app', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(document.head, 'append').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => createAnalytics(LIVE_SITE).start()).not.toThrow()
    expect(warn).toHaveBeenCalledOnce()
  })
})
