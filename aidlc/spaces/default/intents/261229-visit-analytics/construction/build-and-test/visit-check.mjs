// Checks the consent banner, the privacy page and the counting with installed Google Chrome at 360 px wide.
// Builds the app with a made-up measurement ID in its own folder. Also needs `dist/` (npm run build).
// Chrome cannot reach the internet here: every address is answered by this script or refused, so
// nothing is sent to Google. Google's script is replaced by a stand-in that only sets its two cookies.
// Exits 1 if any check fails.
import { spawn } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../../../..')
const WORK = path.join(ROOT, 'node_modules/.visit-check')
const WITH_ID = path.join(WORK, 'site')
const WITHOUT_ID = path.join(ROOT, 'dist')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const LIVE = 'https://fredericomachado.github.io'
const LOCAL = 'http://localhost:4173'
const ID = 'G-TEST123'
const APP_KEY = 'bingo-cards:v1'
const CHOICE_KEY = 'bingo-cards:analytics:v1'
const STAND_IN = `
  document.cookie = '_ga=GA1.1.1.1; Path=/; Max-Age=31536000'
  document.cookie = '_ga_TEST123=GS2.1.1; Path=/; Max-Age=31536000'
`

const results = []
function check(name, pass, detail = '') {
  results.push(pass)
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  [${detail}]`}`)
}

let chrome
const watchdog = setTimeout(() => {
  console.error('FAIL  gave up after 60 seconds')
  chrome?.kill()
  process.exit(1)
}, 60_000)

/** What the made-up internet does. `asked` lists every address outside the app. */
const net = { site: WITH_ID, googleWorks: true, asked: [] }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

async function answer(url) {
  const { origin, pathname } = new URL(url)
  if ((origin === LIVE || origin === LOCAL) && pathname.startsWith('/bingo/')) {
    const name = pathname.slice('/bingo/'.length) || 'index.html'
    return { type: TYPES[path.extname(name)], body: await readFile(path.join(net.site, name)) }
  }
  net.asked.push(url)
  if (origin === 'https://www.googletagmanager.com' && net.googleWorks) {
    return { type: 'text/javascript', body: Buffer.from(STAND_IN) }
  }
  return null
}

async function startChrome() {
  chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(WORK, 'profile')}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  const endpoint = await new Promise((resolve, reject) => {
    let text = ''
    chrome.stderr.on('data', (data) => {
      text += data
      const match = text.match(/DevTools listening on (ws:\S+)/)
      if (match) resolve(match[1])
    })
    chrome.on('error', reject)
    chrome.on('exit', () => reject(new Error(`Chrome stopped early: ${text}`)))
  })
  return new URL(endpoint).host
}

async function openTab(host) {
  const target = await (await fetch(`http://${host}/json/new?about:blank`, { method: 'PUT' })).json()
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })
  let nextId = 0
  const pending = new Map()
  const errors = []
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  async function respond({ requestId, request }) {
    const found = await answer(request.url).catch(() => null)
    if (!found) return send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
    return send('Fetch.fulfillRequest', {
      requestId, responseCode: 200, body: found.body.toString('base64'),
      responseHeaders: [{ name: 'Content-Type', value: found.type ?? 'application/octet-stream' }],
    })
  }
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    } else if (message.method === 'Fetch.requestPaused') {
      respond(message.params).catch((error) => errors.push(error.message))
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.text)
    }
  }
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const tab = {
    errors, evaluate, send,
    has: (id) => evaluate(`${q(id)} !== null`),
    text: (id) => evaluate(`${q(id)}?.textContent ?? ''`),
    pause: (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms)),
    async until(what, expression) {
      const end = Date.now() + 8000
      while (!(await evaluate(expression).catch(() => false))) {
        if (Date.now() > end) throw new Error(`Waited too long for ${what}`)
        await tab.pause(20)
      }
    },
    async open(origin) {
      await send('Page.navigate', { url: `${origin}/bingo/` })
      await tab.until('the app', `location.origin === '${origin}' && ${q('card-list-add-button')} !== null`)
      await tab.pause()
    },
    async reload() {
      await evaluate('window.isOld = true')
      await send('Page.reload')
      await tab.until('the app', `!window.isOld && ${q('card-list-add-button')} !== null`)
      await tab.pause(150)
    },
    /** Clicks with the mouse where the control is, so something covering it would be hit instead. */
    async click(id) {
      await tab.until(id, `${q(id)} !== null`)
      const point = await evaluate(`(() => {
        const e = ${q(id)}
        e.scrollIntoView({ block: 'center' })
        const r = e.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })()`)
      const mouse = { ...point, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse })
      await tab.pause()
    },
    async type(id, value) {
      await tab.until(id, `${q(id)} !== null`)
      await evaluate(`(() => { const e = ${q(id)}; e.focus(); e.select() })()`)
      await send('Input.insertText', { text: String(value) })
    },
    async enter(number) {
      await tab.type('match-panel-number-input', number)
      await tab.click('match-panel-enter-button')
    },
    async key(key, code, text) {
      const press = { key, code: key, windowsVirtualKeyCode: code }
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...press, text })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...press })
      await tab.pause()
    },
    focused: () => evaluate(`document.activeElement.dataset.testid ?? document.activeElement.id`),
    /** The names of the counted actions, or every command given to Google's script. */
    commands: () => evaluate(`(window.dataLayer ?? []).map((entry) => JSON.parse(JSON.stringify([...entry])))`),
    counted: async () => (await tab.commands()).filter(([name]) => name === 'event').map((c) => c.slice(1).join()),
    cookies: () => evaluate('document.cookie'),
    async fits(name) {
      const { scroll, wide, small } = await evaluate(`(() => {
        const shown = (e) => e.getClientRects().length > 0
        const box = (e) => e.getBoundingClientRect()
        return {
          scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          wide: [...document.body.querySelectorAll('*')].filter((e) => shown(e) && box(e).right > 360.5).length,
          small: [...document.querySelectorAll('a, button, input:not([type=radio])')]
            .filter((e) => shown(e) && box(e).height < 44).map((e) => e.dataset.testid || e.textContent),
        }
      })()`)
      check(`NFR3 ${name}: no sideways scroll at 360 px`, scroll <= 360 && wide === 0, `content ${scroll} px`)
      check(`NFR3 ${name}: controls at least 44 px high`, small.length === 0, small.join())
    },
    async picture(name) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      await writeFile(path.join(HERE, `screen-${name}.png`), Buffer.from(data, 'base64'))
    },
  }
  await Promise.all(['Page.enable', 'Runtime.enable', 'Accessibility.enable'].map((method) => send(method)))
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true })
  return tab
}

const card = (shift) => Array.from({ length: 25 }, (_, square) =>
  square === 12 ? null : (square % 5) * 15 + Math.floor(square / 5) + 1 + shift)
/** What the version live today saves. */
const SAVED = JSON.stringify({
  cards: [1, 2].map((id) => ({ id, numbers: card(id - 1) })),
  nextCardId: 3, rule: { kind: 'horizontal' }, drawn: [3],
})
const FIRST_ROW = card(0).slice(0, 5)
const isInView = (id) => `(() => {
  const r = document.querySelector('[data-testid="${id}"]').getBoundingClientRect()
  return r.top >= 0 && r.bottom <= innerHeight
})()`

try {
  await rm(WORK, { recursive: true, force: true })
  await mkdir(WORK, { recursive: true })
  process.env.VITE_GA_MEASUREMENT_ID = ID
  await build({ root: ROOT, logLevel: 'error', build: { outDir: WITH_ID } })
  const host = await startChrome()
  const tab = await openTab(host)

  // Before choosing.
  await tab.open(LIVE)
  await tab.evaluate(`localStorage.setItem('${APP_KEY}', ${JSON.stringify(SAVED)}); document.cookie = 'other=1; Path=/'`)
  await tab.reload()
  check('NFR2 cards and match saved by the live version load', !(await tab.has('app-load-problem')) &&
    (await tab.has('card-1')) && (await tab.has('card-2')) && (await tab.has('drawn-number-3')))
  check('FR1.1 a new visitor sees the banner', (await tab.text('consent-banner')).includes('Google Analytics'))
  const looks = await tab.evaluate(`['refuse', 'accept'].map((name) => {
    const e = document.querySelector('[data-testid="consent-banner-' + name + '-button"]')
    const s = getComputedStyle(e)
    return [e.offsetWidth, e.offsetHeight, s.color, s.backgroundColor, s.border, s.font].join()
  })`)
  check('FR1.1 "Refuse" and "Accept" have the same size and look', looks[0] === looks[1], looks[0])
  await tab.fits('banner')
  await tab.picture('banner')
  check('NFR4 the number field\'s button is on the first screen with the banner', await tab.evaluate(isInView('match-panel-enter-button')))

  const { nodes } = await tab.send('Accessibility.getFullAXTree')
  const spoken = nodes.filter((n) => !n.ignored).map((n) => `${n.role?.value}:${n.name?.value}`)
  check('NFR3 the banner has a name and named buttons for a screen reader',
    ['region:Counting visits', 'button:Privacy', 'button:Refuse', 'button:Accept'].every((s) => spoken.includes(s)))

  for (const number of FIRST_ROW) await tab.enter(number)
  check('FR1.5 a match can be played while the banner shows',
    (await tab.has('consent-banner')) && (await tab.text('match-panel-announcement')).includes('BINGO'))
  await tab.evaluate('window.scrollTo(0, 0)')
  check('NFR4 the BINGO message is on the first screen with the banner', await tab.evaluate(isInView('match-panel-announcement')))
  await tab.picture('banner-bingo')
  check('FR1.2 before a choice: nothing asked from outside, nothing queued, no new cookie',
    net.asked.length === 0 && (await tab.commands()).length === 0 && (await tab.cookies()) === 'other=1', net.asked.join())

  // Refuse, with the keyboard only.
  await tab.reload()
  const order = []
  for (let i = 0; i < 3; i++) {
    await tab.key('Tab', 9)
    order.push(await tab.focused())
  }
  check('NFR3 the Tab key reaches Privacy, Refuse, Accept in order',
    order.join() === 'consent-banner-privacy,consent-banner-refuse-button,consent-banner-accept-button' ||
    order.join() === 'consent-banner-privacy-button,consent-banner-refuse-button,consent-banner-accept-button', order.join())
  await tab.evaluate(`document.querySelector('[data-testid="consent-banner-refuse-button"]').focus()`)
  await tab.key('Enter', 13, '\r')
  check('NFR3 Enter refuses, and the focus moves to the title',
    !(await tab.has('consent-banner')) && (await tab.focused()) === 'app-title')
  await tab.reload()
  const refused = JSON.parse(await tab.evaluate(`localStorage.getItem('${CHOICE_KEY}')`))
  check('FR1.3 the refusal and its date are kept, and the banner stays away',
    refused.choice === 'refused' && !Number.isNaN(Date.parse(refused.chosenAt)) && !(await tab.has('consent-banner')))
  await tab.click('match-panel-new-match-button')
  await tab.enter(1)
  check('FR1.2 after refusing: nothing asked from outside, no new cookie',
    net.asked.length === 0 && (await tab.cookies()) === 'other=1', net.asked.join())

  // Accept in the banner.
  await tab.evaluate(`localStorage.removeItem('${CHOICE_KEY}'); localStorage.setItem('${APP_KEY}', ${JSON.stringify(
    JSON.stringify({ ...JSON.parse(SAVED), drawn: [] }))})`)
  await tab.reload()
  await tab.click('consent-banner-accept-button')
  await tab.until('the stand-in script', `document.cookie.includes('_ga_TEST123')`)
  check('FR2.1 accepting asks for Google\'s script once, and for nothing else',
    net.asked.join() === `https://www.googletagmanager.com/gtm.js?id=${ID}`, net.asked.join())
  const [consent, settings, start] = await tab.commands()
  check('FR2.5 ads are denied and Google\'s ad features are off',
    ['ad_storage', 'ad_user_data', 'ad_personalization'].every((name) => consent[2][name] === 'denied') &&
    consent[2].analytics_storage === 'granted' && settings[1].allow_google_signals === false &&
    settings[1].allow_ad_personalization_signals === false && start[0] === 'js')

  await tab.click('card-list-add-button')
  for (const [square, number] of card(5).entries()) {
    if (number !== null) await tab.type(`card-editor-square-${square}`, number)
  }
  await tab.click('card-editor-save-button')
  await tab.until('card 3', `document.querySelector('[data-testid="card-3"]') !== null`)
  for (const number of FIRST_ROW) await tab.enter(number)
  const counted = (await tab.counted()).join()
  check('FR2.2 FR2.3 a typed card, a match and a BINGO are counted once, by name only',
    counted === 'card_typed,match_started,bingo', counted)
  await tab.reload()
  check('FR2.1 FR2.2 the next visit loads the script once more and does not count the old match again',
    net.asked.length === 2 && (await tab.counted()).length === 0 && !(await tab.has('consent-banner')))

  // Withdraw on the privacy page, with a second tab open.
  const second = await openTab(host)
  await second.open(LIVE)
  await tab.send('Page.bringToFront')
  await tab.click('app-privacy-button')
  check('FR3.1 NFR3 the privacy page opens with its title focused and says the choice',
    (await tab.focused()) === 'privacy-page-title' && (await tab.text('privacy-page-choice')).includes('You accepted'))
  await tab.fits('privacy page')
  const link = await tab.evaluate(`document.querySelector('[data-testid="privacy-page-google-link"]').href`)
  check('FR3.1 it links to Google\'s own explanation', link === 'https://policies.google.com/technologies/partner-sites', link)
  await tab.evaluate('window.scrollTo(0, 0)')
  await tab.picture('privacy')
  await tab.click('privacy-page-refuse-button')
  check('FR1.4 refusing later deletes Google\'s two cookies and no other', (await tab.cookies()) === 'other=1', await tab.cookies())
  check('FR1.4 it also turns Google\'s own off switch on', await tab.evaluate(`window['ga-disable-${ID}'] === true`))
  await tab.click('privacy-page-back-button')
  check('NFR3 Back returns the focus to the Privacy button', ['app-privacy', 'app-privacy-button'].includes(await tab.focused()))
  await tab.click('match-panel-new-match-button')
  await tab.enter(1)
  await second.pause(150)
  await second.click('match-panel-new-match-button')
  await second.enter(2)
  check('FR1.4 nothing more is counted, in this tab or the other one', (await tab.counted()).length === 0 &&
    (await second.counted()).length === 0 && (await second.evaluate(`window['ga-disable-${ID}'] === true`)))
  const before = net.asked.length
  await tab.reload()
  check('FR1.4 the next visit asks nothing from Google', net.asked.length === before && !(await tab.has('consent-banner')))

  // Google blocked.
  net.googleWorks = false
  await tab.click('app-privacy-button')
  await tab.click('privacy-page-accept-button')
  await tab.click('privacy-page-back-button')
  await tab.reload()
  // Number 2 is already entered: the second tab saved it.
  await tab.enter(3)
  const messages = await tab.evaluate(
    `[...document.querySelectorAll('[role=alert]')].map((e) => e.textContent.trim()).join('')`)
  check('NFR1 with Google blocked, the app works and shows no error',
    net.asked.length > before && (await tab.has('drawn-number-3')) && messages === '', messages)

  // Anywhere but the published app, and the published app without an ID.
  const asked = net.asked.length
  await tab.open(LOCAL)
  check('FR2.4 on a developer\'s computer: no banner, no Privacy button, nothing sent',
    !(await tab.has('consent-banner')) && !(await tab.has('app-privacy-button')) && net.asked.length === asked)
  net.site = WITHOUT_ID
  await tab.evaluate('localStorage.clear()')
  await tab.open(LIVE)
  await tab.evaluate(`localStorage.removeItem('${CHOICE_KEY}')`)
  await tab.reload()
  check('Without a measurement ID the published app asks nothing and sends nothing',
    !(await tab.has('consent-banner')) && !(await tab.has('app-privacy-button')) && net.asked.length === asked)

  const errors = [...tab.errors, ...second.errors]
  check('No errors in the page', errors.length === 0, errors.join('; '))
  console.log(`Chrome: ${await tab.evaluate('navigator.userAgent')}`)
} catch (error) {
  check('The run finished', false, error.stack)
} finally {
  clearTimeout(watchdog)
  if (chrome && chrome.exitCode === null) {
    const exited = new Promise((resolve) => chrome.once('exit', resolve))
    chrome.kill()
    await exited
  }
  await rm(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`${results.filter(Boolean).length} passed, ${results.filter((r) => !r).length} failed`)
process.exit(results.every(Boolean) ? 0 : 1)
