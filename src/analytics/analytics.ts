/** The only names ever sent. An action goes out as its name, without any details. */
export type CountedAction = 'card_typed' | 'card_scanned' | 'match_started' | 'bingo'

export interface Analytics {
  /** `false` anywhere but on the published app. Then nothing is asked and nothing is sent. */
  isAvailable: boolean
  /** Counts this visit once and allows `count`. Call it only after the person accepted. */
  start: () => void
  /** Stops all counting and deletes the cookies. */
  stop: () => void
  /** Counts an action. Does nothing unless counting was started. */
  count: (action: CountedAction) => void
}

export interface AnalyticsSettings {
  /** Where the app is open, such as `https://example.com`. */
  origin: string
  /** Google's ID for this app, which starts with "G-". */
  measurementId: string | undefined
}

declare global {
  interface Window {
    dataLayer?: unknown[]
    [disableSwitch: `ga-disable-${string}`]: boolean | undefined
  }
}

const LIVE_ORIGIN = 'https://fredericomachado.github.io'
const MEASUREMENT_ID = /^G-[A-Z0-9]+$/i
const ONE_YEAR_IN_SECONDS = 365 * 24 * 60 * 60

const NO_ADS = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
const GRANTED = { ...NO_ADS, analytics_storage: 'granted' }
const DENIED = { ...NO_ADS, analytics_storage: 'denied' }

const TAG_SETTINGS = {
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
  // Keeps the cookies on this exact address, where `deleteCookies` can reach them.
  cookie_domain: 'none',
  cookie_expires: ONE_YEAR_IN_SECONDS,
  // Without this, every visit would make the cookies last another year.
  cookie_update: false,
}

const UNAVAILABLE: Analytics = {
  isAvailable: false,
  start: () => {},
  stop: () => {},
  count: () => {},
}

/** Hands a command to Google's script, or leaves it in the queue the script reads on loading. */
function gtag(..._command: unknown[]) {
  window.dataLayer ??= []
  // Google's script ignores a plain array: it needs the `arguments` object itself.
  window.dataLayer.push(arguments)
}

/** Adds Google's script to the page. Once it has loaded, it sends one page view by itself. */
function loadTag(measurementId: string) {
  gtag('consent', 'default', GRANTED)
  gtag('set', TAG_SETTINGS)
  gtag('js', new Date())

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${measurementId}`
  script.addEventListener('error', () => {
    console.warn('Google Analytics could not be loaded, so this visit is not counted.')
  })
  document.head.append(script)
}

function deleteCookies(measurementId: string) {
  for (const name of ['_ga', measurementId.replace(/^G-/i, '_ga_')]) {
    document.cookie = `${name}=; Max-Age=0; Path=/`
  }
}

/** Counting is an extra: a problem with it is logged and never reaches the app. */
function safely(action: () => void) {
  try {
    action()
  } catch (error) {
    console.warn('Counting visits failed.', error)
  }
}

export function createAnalytics({ origin, measurementId = '' }: AnalyticsSettings): Analytics {
  if (origin !== LIVE_ORIGIN || !MEASUREMENT_ID.test(measurementId)) return UNAVAILABLE

  /** Google's own off switch. Its script checks it before it sends anything or sets a cookie. */
  const disableSwitch = `ga-disable-${measurementId}` as const
  let isLoaded = false
  let isCounting = false

  return {
    isAvailable: true,
    start: () =>
      safely(() => {
        if (isCounting) return
        window[disableSwitch] = false
        if (isLoaded) gtag('consent', 'update', GRANTED)
        else loadTag(measurementId)
        isLoaded = true
        isCounting = true
      }),
    stop: () =>
      safely(() => {
        isCounting = false
        // Set before the consent changes, because that change alone can make the script send.
        window[disableSwitch] = true
        if (isLoaded) gtag('consent', 'update', DENIED)
        deleteCookies(measurementId)
      }),
    count: (action) =>
      safely(() => {
        if (isCounting) gtag('event', action)
      }),
  }
}

/** The app's own counting, set up from the address it is open on and the build. */
export const siteAnalytics = createAnalytics({
  origin: window.location.origin,
  measurementId: import.meta.env.VITE_GA_MEASUREMENT_ID,
})
