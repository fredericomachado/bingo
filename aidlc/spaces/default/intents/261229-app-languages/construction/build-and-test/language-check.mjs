// Checks the app in its four languages with installed Google Chrome at 360 px wide.
// Each language runs in a private window of its own, with that language as the phone's.
// Builds the app with a made-up measurement ID in its own folder, so the banner and the privacy
// page show. Chrome gets the app from this script and cannot reach the internet.
// With the word "live", it checks the published app instead, and still blocks Google.
// Exits 1 if any check fails.
import { spawn } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, runnerImport } from 'vite'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../../../..')
const WORK = path.join(ROOT, 'node_modules/.language-check')
const SITE = path.join(WORK, 'site')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const ORIGIN = 'https://fredericomachado.github.io'
const IS_LIVE = process.argv[2] === 'live'
const APP_KEY = 'bingo-cards:v1'
const LANGUAGE_KEY = 'bingo-cards:language:v1'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

/** Written by hand, so a wrong text in the app is not compared with itself. */
const RUNS = [
  {
    code: 'en', phone: 'en-GB', title: 'Bingo Cards', winners: 'Cards 1 and 999998 win',
    oneHit: '1 hit', hits: '6 hits', other: { code: 'fr', keys: 'fr' },
  },
  {
    code: 'pt-BR', phone: 'pt-PT', title: 'Cartelas de Bingo', winners: 'As cartelas 1 e 999998 ganharam',
    oneHit: '1 acerto', hits: '6 acertos', other: { code: 'fr', keys: 'fr' },
  },
  {
    code: 'es', phone: 'es-MX', title: 'Cartones de bingo', winners: 'Ganan los cartones 1 y 999998',
    oneHit: '1 acierto', hits: '6 aciertos', other: { code: 'pt-BR', keys: 'po' },
  },
  {
    code: 'fr', phone: 'fr-CA', title: 'Cartes de bingo', winners: 'Les cartes 1 et 999998 gagnent',
    oneHit: '1 bon numéro', hits: '6 bons numéros', other: { code: 'pt-BR', keys: 'po' },
  },
]

let chrome
const watchdog = setTimeout(() => {
  console.error('FAIL  gave up after 80 seconds')
  chrome?.kill()
  process.exit(1)
}, 80_000)

async function startChrome() {
  chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(WORK, 'profile')}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    ...(IS_LIVE ? [] : ['--host-resolver-rules=MAP * ~NOTFOUND']), 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  return new Promise((resolve, reject) => {
    let text = ''
    chrome.stderr.on('data', (data) => {
      text += data
      const match = text.match(/DevTools listening on (ws:\S+)/)
      if (match) resolve(match[1])
    })
    chrome.on('error', reject)
    chrome.on('exit', () => reject(new Error(`Chrome stopped early: ${text}`)))
  })
}

async function connect(address, onEvent = () => {}) {
  const socket = new WebSocket(address)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })
  let nextId = 0
  const pending = new Map()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return onEvent(message)
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  }
  return (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

/**
 * Runs in the page. Finds text that leaves its box, overlaps other text or is split inside a
 * word, content wider than the screen, and controls that are too low.
 */
function measure() {
  const root = document.querySelector('.dialog-backdrop') ?? document.body
  const isShown = (e) => e.getClientRects().length > 0 && !e.closest('.visually-hidden, [hidden], option')
  const short = (text) => text.trim().slice(0, 40)
  const problems = []
  const scroll = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
  if (scroll > innerWidth) problems.push(`page is ${scroll} px wide`)

  const pieces = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || !isShown(node.parentElement)) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const boxes = [...range.getClientRects()]
    pieces.push({ text: short(node.data), boxes })
    if (boxes.some((b) => b.left < -0.5 || b.right > innerWidth + 0.5)) {
      problems.push(`off the screen: ${short(node.data)}`)
    }
    for (let e = node.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      if (getComputedStyle(e).display === 'inline') continue
      const o = e.getBoundingClientRect()
      if (boxes.some((b) => b.left < o.left - 1 || b.right > o.right + 1 || b.top < o.top - 3 || b.bottom > o.bottom + 3)) {
        problems.push(`leaves its ${e.tagName.toLowerCase()}: ${short(node.data)}`)
        break
      }
    }
    for (const { 0: word, index } of node.data.matchAll(/[\p{L}\p{N}’']+/gu)) {
      range.setStart(node, index)
      range.setEnd(node, index + word.length)
      if (new Set([...range.getClientRects()].map((b) => Math.round(b.top))).size > 1) {
        problems.push(`word split over two lines: ${word}`)
      }
    }
  }
  pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => {
    const isOver = a.boxes.some((p) => b.boxes.some((q) =>
      Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 &&
      Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3))
    if (isOver) problems.push(`overlap: ${a.text} / ${b.text}`)
  }))
  for (const e of root.querySelectorAll('a, button, select, input:not([type=radio]), .rule-option')) {
    const { height } = e.getBoundingClientRect()
    if (isShown(e) && height < 44) problems.push(`${height} px high: ${e.dataset.testid ?? short(e.textContent)}`)
  }
  return problems
}

async function openPhone(endpoint, browser, phoneLanguage) {
  const { browserContextId } = await browser('Target.createBrowserContext')
  const { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId })
  const errors = []
  const asked = []
  const send = await connect(`ws://${new URL(endpoint).host}/devtools/page/${targetId}`, ({ method, params }) => {
    if (method === 'Fetch.requestPaused') respond(params).catch((error) => errors.push(error.message))
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.text)
  })

  async function respond({ requestId, request }) {
    const { origin, pathname } = new URL(request.url)
    if (origin === ORIGIN && pathname.startsWith('/bingo/')) {
      if (IS_LIVE) return send('Fetch.continueRequest', { requestId })
      const name = pathname.slice('/bingo/'.length) || 'index.html'
      const body = await readFile(path.join(SITE, name)).catch(() => null)
      if (body) {
        return send('Fetch.fulfillRequest', {
          requestId, responseCode: 200, body: body.toString('base64'),
          responseHeaders: [{ name: 'Content-Type', value: TYPES[path.extname(name)] ?? 'application/octet-stream' }],
        })
      }
    }
    asked.push(request.url)
    if (origin === 'https://www.googletagmanager.com') {
      // A stand-in for Google's script: it only notes what that script would read.
      return send('Fetch.fulfillRequest', {
        requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
        body: Buffer.from('window.titleForGoogle = document.title').toString('base64'),
      })
    }
    return send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
  }

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const layout = []
  const phone = {
    errors, asked, evaluate, layout, send,
    has: (id) => evaluate(`${q(id)} !== null`),
    text: (id) => evaluate(`${q(id)}?.textContent.trim() ?? ''`),
    pause: (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms)),
    async until(what, expression) {
      const end = Date.now() + 8000
      while (!(await evaluate(expression).catch(() => false))) {
        if (Date.now() > end) throw new Error(`Waited too long for ${what}`)
        await phone.pause(20)
      }
    },
    /** Opens the app, first putting `saved` in place of everything this browser keeps for it. */
    async open(saved) {
      if (saved) {
        await evaluate(`localStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(saved)})) localStorage.setItem(k, v)`)
      }
      await evaluate('window.isOld = true')
      await send('Page.navigate', { url: `${ORIGIN}/bingo/` })
      await phone.until('the app', `!window.isOld && ${q('card-list-add-button')} !== null`)
      await phone.pause()
    },
    /** Clicks with the mouse where the control is, so something covering it would be hit instead. */
    async click(id) {
      await phone.until(id, `${q(id)} !== null`)
      const point = await evaluate(`(() => {
        const e = ${q(id)}
        e.scrollIntoView({ block: 'center' })
        const r = e.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })()`)
      const mouse = { ...point, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse })
      await phone.pause()
    },
    async type(id, value) {
      await phone.until(id, `${q(id)} !== null`)
      await evaluate(`(() => { const e = ${q(id)}; e.focus(); e.select() })()`)
      await send('Input.insertText', { text: String(value) })
    },
    async enter(number) {
      await phone.type('match-panel-number-input', number)
      await phone.click('match-panel-enter-button')
    },
    /** Picks a language as a keyboard user does: focus the menu and type the name's first letters. */
    async pickWithKeys(keys) {
      await evaluate(`${q('language-menu-select')}.focus()`)
      for (const key of keys) {
        const press = { key, code: `Key${key.toUpperCase()}`, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }
        await send('Input.dispatchKeyEvent', { type: 'keyDown', ...press, text: key })
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...press })
      }
      await phone.pause(100)
    },
    async measure(name) {
      const found = await evaluate(`(${measure})()`)
      layout.push({ name, found })
    },
    async picture(name) {
      const height = await evaluate('Math.min(document.documentElement.scrollHeight, 2400)')
      const { data } = await send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 360, height, scale: 1 },
      })
      await writeFile(path.join(HERE, `screen-${name}.png`), Buffer.from(data, 'base64'))
    },
  }
  await Promise.all(['Page.enable', 'Runtime.enable', 'Accessibility.enable'].map((method) => send(method)))
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true })
  const { userAgent } = await browser('Browser.getVersion')
  await send('Emulation.setUserAgentOverride', { userAgent, acceptLanguage: `${phoneLanguage},en` })
  return phone
}

const NUMBERS = Array.from({ length: 25 }, (_, square) =>
  square === 12 ? null : (square % 5) * 15 + Math.floor(square / 5) + 1)
/** What the version live before this work saves, with the longest card number there is room for. */
const match = (changes = {}) => JSON.stringify({
  cards: [1, 999998].map((id) => ({ id, numbers: NUMBERS })),
  nextCardId: 999999, rule: { kind: 'horizontal' }, drawn: [3], ...changes,
})
const FIRST_ROW = NUMBERS.slice(0, 5)
const saved = (changes) => ({ [APP_KEY]: match(changes) })
const failWith = (name) => `navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', '${name}') }`
const SHOW_CARD = `navigator.mediaDevices.getUserMedia = async () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 300
  const context = canvas.getContext('2d')
  setInterval(() => { context.fillStyle = 'grey'; context.fillRect(0, 0, 300, 300) }, 50)
  return canvas.captureStream()
}`

async function checkLanguage(endpoint, browser, texts, run) {
  const results = []
  const check = (name, pass, detail = '') => results.push({ name: `${run.code}: ${name}`, pass, detail })
  const t = texts[run.code]
  const other = texts[run.other.code]
  const phone = await openPhone(endpoint, browser, run.phone)
  const readPage = () => phone.evaluate(`({ lang: document.documentElement.lang, title: document.title, heading: document.querySelector('h1').textContent, kept: localStorage.getItem('${LANGUAGE_KEY}') })`)

  try {
    // First visit, with nothing saved. A blank page of the app's address gives access to its storage.
    await phone.send('Page.navigate', { url: `${ORIGIN}/bingo/` })
    await phone.until('the app', `document.querySelector('h1') !== null`)
    const first = await readPage()
    check(`FR1.2 FR2.2 FR2.3 a phone set to ${run.phone} opens it in this language, with its lang and title`,
      first.lang === run.code && first.title === run.title && first.heading === run.title, JSON.stringify(first))
    check('NFR1 nothing about the language is saved until one is chosen', first.kept === null)
    const names = await phone.evaluate(`[...document.querySelectorAll('[data-testid="language-menu-select"] option')].map((e) => e.textContent + '/' + e.lang).join()`)
    check('FR1.1 FR1.3 the menu names the four languages in themselves',
      names === 'English/en,Português/pt-BR,Español/es,Français/fr', names)
    const { nodes } = await phone.send('Accessibility.getFullAXTree')
    const menu = nodes.find((n) => !n.ignored && ['combobox', 'listbox', 'PopUpButton'].includes(n.role?.value))
    check('NFR5 a screen reader gets the menu\'s name', menu?.name?.value === t.language, `${menu?.role?.value}: ${menu?.name?.value}`)
    const looks = await phone.evaluate(`['refuse', 'accept'].map((name) => {
      const e = document.querySelector('[data-testid="consent-banner-' + name + '-button"]')
      const s = getComputedStyle(e)
      return [e.offsetWidth, e.offsetHeight, s.color, s.backgroundColor, s.border, s.font].join()
    })`)
    check('"Refuse" and "Accept" still have the same size and look', looks[0] === looks[1], looks[0])
    await phone.measure('main screen, empty, with the banner')

    // A match saved by the version before this one.
    await phone.open(saved())
    check('NFR1 cards and match saved before load', !(await phone.has('app-load-problem')) && (await phone.has('card-1')) &&
      (await phone.has('card-999998')) && (await phone.has('drawn-number-3')))
    await phone.measure('match in progress')
    await phone.enter(3)
    await phone.measure('number already entered')

    // Another language, with the keyboard, while a message shows.
    const before = await phone.evaluate(`localStorage.getItem('${APP_KEY}')`)
    check('A refused number is explained in this language', (await phone.text('match-panel-problem')) === t.refusals['already-entered'](3), await phone.text('match-panel-problem'))
    await phone.pickWithKeys(run.other.keys)
    const second = await readPage()
    check('FR1.4 NFR5 choosing another language with the keyboard changes text, lang and title at once',
      second.lang === run.other.code && second.title === other.appTitle && second.heading === other.appTitle, JSON.stringify(second))
    check('FR1.4 the message already showing changes too', (await phone.text('match-panel-problem')) === other.refusals['already-entered'](3), await phone.text('match-panel-problem'))
    check('FR1.4 cards and drawn numbers stay', (await phone.has('drawn-number-3')) && (await phone.evaluate(`localStorage.getItem('${APP_KEY}')`)) === before)
    await phone.open()
    const third = await readPage()
    check('FR1.5 the choice wins over the phone\'s language on the next visit', third.lang === run.other.code && third.kept === run.other.code, JSON.stringify(third))
    await phone.evaluate(`localStorage.setItem('${LANGUAGE_KEY}', 'xx')`)
    await phone.open()
    check('NFR1 a damaged choice is ignored, and the cards stay', (await readPage()).lang === run.code && (await phone.has('card-1')))

    // The browser cannot save.
    await phone.evaluate(`Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError') }`)
    await phone.pickWithKeys(run.other.keys)
    check('NFR4 the language changes even when it cannot be saved', (await readPage()).lang === run.other.code)
    await phone.open()
    await phone.evaluate(`Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError') }`)
    await phone.enter(4)
    await phone.enter(76)
    await phone.measure('changes not saved, and a number out of range')

    // The main screen in its other states.
    await phone.open() // Saving works again.
    await phone.open({ [APP_KEY]: '{' })
    await phone.measure('saved cards unreadable')
    await phone.open(saved({ drawn: [], rule: { kind: 'shape', shape: 'frame' } }))
    await phone.measure('ready to start')
    await phone.picture(`${run.code}-main`)
    await phone.open(saved({ drawn: [], rule: { kind: 'hits', count: 1 } }))
    const one = await phone.text('match-panel-rule')
    await phone.open(saved({ drawn: [], rule: { kind: 'hits', count: 6 } }))
    const six = await phone.text('match-panel-rule')
    check('FR2.4 one hit and six hits', one === run.oneHit && six === run.hits, `${one}, ${six}`)

    // Questions, and a BINGO.
    await phone.open(saved())
    await phone.click('match-panel-new-match-button')
    await phone.measure('question: start a new match')
    await phone.click('confirm-dialog-cancel-button')
    await phone.open(saved({ drawn: [] }))
    for (const number of FIRST_ROW) await phone.enter(number)
    const won = await phone.text('match-panel-announcement')
    check('FR2.4 FR2.5 a BINGO with two winners', won.includes('BINGO') && won.includes(run.winners), won)
    await phone.measure('BINGO with two winners')
    await phone.picture(`${run.code}-bingo`)
    await phone.click('card-999998-delete-button')
    await phone.measure('question: delete a card after a BINGO')
    await phone.click('confirm-dialog-cancel-button')
    await phone.click('card-999998-edit-button')
    await phone.measure('card form, editing')
    await phone.type('card-editor-square-0', 15)
    await phone.click('card-editor-save-button')
    await phone.measure('question: change a card after a BINGO')
    await phone.picture(`${run.code}-question`)
    await phone.click('confirm-dialog-cancel-button')
    await phone.click('card-editor-cancel-button')
    await phone.click('match-panel-change-rule-button')
    await phone.click('rule-picker-full-option')
    await phone.click('rule-picker-save-button')
    await phone.measure('question: change how to win after a BINGO')
    await phone.click('confirm-dialog-cancel-button')

    // How to win.
    await phone.measure('how to win')
    await phone.click('rule-picker-custom-option')
    await phone.click('rule-picker-save-button')
    await phone.measure('drawing a shape, none drawn')
    await phone.click('rule-picker-hits-option')
    await phone.type('rule-picker-hits-input', 99)
    await phone.click('rule-picker-save-button')
    await phone.measure('number of hits, out of range')
    await phone.click('rule-picker-cancel-button')

    // Card form.
    await phone.click('match-panel-new-match-button')
    await phone.click('card-list-add-button')
    await phone.measure('card form, new')
    await phone.type('card-editor-number-input', 1)
    for (let square = 0; square < 5; square++) await phone.type(`card-editor-square-${square}`, 99)
    await phone.type('card-editor-square-5', 'x')
    await phone.type('card-editor-square-6', 17)
    await phone.type('card-editor-square-11', 17)
    await phone.click('card-editor-save-button')
    await phone.measure('card form, every problem')
    await phone.picture(`${run.code}-form`)
    check('The language menu is on the main screen only', !(await phone.has('language-menu-select')))

    // Scanner. Its own check covers reading; here a stand-in camera shows the texts.
    await phone.evaluate(SHOW_CARD)
    await phone.click('card-editor-scan-button')
    await phone.until('the live view', `document.querySelector('[data-testid="card-scanner-take-button"]')?.disabled === false`)
    await phone.measure('scanner, live view')
    await phone.click('card-scanner-cancel-button')
    for (const problem of ['NotAllowedError', 'NotFoundError', 'SecurityError']) {
      await phone.evaluate(failWith(problem))
      await phone.click('card-editor-scan-button')
      await phone.until('the camera problem', `document.querySelector('[data-testid="card-scanner-retry-button"]') !== null`)
      await phone.measure(`scanner, ${problem}`)
      await phone.click('card-scanner-cancel-button')
    }
    await phone.click('card-editor-cancel-button')

    // Privacy, and what Google's script would read.
    await phone.click('app-privacy-button')
    await phone.measure('privacy, not chosen')
    await phone.click('privacy-page-refuse-button')
    await phone.measure('privacy, refused')
    await phone.click('privacy-page-accept-button')
    await phone.until('the stand-in script', 'window.titleForGoogle !== undefined')
    await phone.measure('privacy, accepted')
    await phone.picture(`${run.code}-privacy`)
    await phone.open()
    await phone.until('the stand-in script', 'window.titleForGoogle !== undefined')
    const seen = await phone.evaluate('window.titleForGoogle')
    check('The title is already in this language when Google\'s script starts', seen === run.title, seen)
    const beyond = phone.asked.filter((url) => !url.startsWith('https://www.googletagmanager.com/gtm.js'))
    check('Nothing else is asked from outside, such as a translation service', beyond.length === 0, beyond.join())

    const bad = phone.layout.filter(({ found }) => found.length > 0)
    check(`NFR2 ${phone.layout.length} screens fit 360 px, with no text cut off, split or overlapping, and controls at least 44 px high`,
      bad.length === 0, bad.map(({ name, found }) => `\n        ${name}: ${[...new Set(found)].join(' | ')}`).join(''))
    check('No errors in the page', phone.errors.length === 0, phone.errors.join('; '))

    // The measuring itself must be able to fail.
    await phone.evaluate(`document.querySelector('[data-testid="card-list-add-button"]').style.cssText = 'width: 40px; min-width: 0; height: 30px; min-height: 0; white-space: nowrap'`)
    const spoiled = await phone.evaluate(`(${measure})()`)
    check('The layout check notices a spoiled button', spoiled.some((p) => p.startsWith('leaves its button')) && spoiled.some((p) => p.startsWith('30 px high')))
  } catch (error) {
    check('The run finished', false, error.stack)
  }
  return results
}

let all = []
try {
  await rm(WORK, { recursive: true, force: true })
  await mkdir(WORK, { recursive: true })
  const { module } = await runnerImport(path.join(ROOT, 'src/i18n/messages.ts'))
  if (!IS_LIVE) {
    process.env.VITE_GA_MEASUREMENT_ID = 'G-TEST123'
    await build({ root: ROOT, logLevel: 'error', build: { outDir: SITE } })
  }
  const endpoint = await startChrome()
  const browser = await connect(endpoint)
  all = (await Promise.all(RUNS.map((run) => checkLanguage(endpoint, browser, module.MESSAGES, run)))).flat()
  console.log((await browser('Browser.getVersion')).product)
} catch (error) {
  all.push({ name: 'The run finished', pass: false, detail: error.stack })
} finally {
  clearTimeout(watchdog)
  if (chrome && chrome.exitCode === null) {
    const exited = new Promise((resolve) => chrome.once('exit', resolve))
    chrome.kill()
    await exited
  }
  await rm(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
for (const { name, pass, detail } of all) {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${pass || !detail ? '' : `  [${detail}]`}`)
}
console.log(`${all.filter((r) => r.pass).length} passed, ${all.filter((r) => !r.pass).length} failed`)
process.exit(all.every((r) => r.pass) ? 0 : 1)
