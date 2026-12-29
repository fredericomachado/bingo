// Drives the built app in installed Google Chrome at 360 px wide and checks it.
// Needs `dist/` (npm run build). Uses its own Chrome profile and installs nothing.
// Exits 1 if any check fails.
import { spawn } from 'node:child_process'
import { rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../../../..')
const PROFILE = path.join(ROOT, 'node_modules/.browser-check')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const WIDTH = 360
const MIN_TAP = 44
const LIMIT_MS = 1000

const results = []
const requests = new Set()
const pageErrors = []
function check(name, pass, detail = '') {
  results.push(pass)
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  [${detail}]`}`)
}

let chrome
let server
const watchdog = setTimeout(() => {
  console.error('FAIL  gave up after 60 seconds')
  chrome?.kill()
  process.exit(1)
}, 60_000)

async function openBrowser(url) {
  chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${PROFILE}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', 'about:blank',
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
  const targets = await (await fetch(`http://${new URL(endpoint).host}/json`)).json()
  const socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })

  let nextId = 0
  const pending = new Map()
  const waiting = new Map()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
      return
    }
    if (message.method === 'Network.requestWillBeSent') requests.add(message.params.request.url)
    if (message.method === 'Runtime.exceptionThrown') {
      pageErrors.push(message.params.exceptionDetails.text)
    }
    waiting.get(message.method)?.()
    waiting.delete(message.method)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    })
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    }
    return result.value
  }
  const go = async (method, params) => {
    const loaded = new Promise((resolve) => waiting.set('Page.loadEventFired', resolve))
    await send(method, params)
    await loaded
    await evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const page = {
    send, evaluate,
    reload: () => go('Page.reload', {}),
    has: (id) => evaluate(`${q(id)} !== null`),
    text: (id) => evaluate(`${q(id)}?.textContent ?? ''`),
    disabled: (id) => evaluate(`${q(id)}.disabled`),
    async click(id) {
      const point = await evaluate(`(() => {
        const e = ${q(id)}
        if (!e) throw new Error('No element ${id}')
        e.scrollIntoView({ block: 'center' })
        const r = e.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })()`)
      const mouse = { ...point, button: 'left', clickCount: 1 }
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse })
    },
    async type(id, value) {
      await evaluate(`(() => { const e = ${q(id)}; e.focus(); e.select() })()`)
      await send('Input.insertText', { text: String(value) })
    },
    async enter(number) {
      await page.type('match-panel-number-input', number)
      await page.click('match-panel-enter-button')
    },
    async fits(name) {
      const { scroll, wide, small } = await evaluate(`(() => {
        const shown = (e) => e.getClientRects().length > 0
        const scope = document.querySelector('[role=alertdialog]') ?? document
        const controls = [...scope.querySelectorAll('button, input:not([type=radio]), .rule-option')]
        return {
          scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          wide: [...document.body.querySelectorAll('*')].filter((e) => shown(e) &&
            e.getBoundingClientRect().right > ${WIDTH} + 0.5).map((e) => e.className || e.tagName),
          small: controls.filter((e) => shown(e) && e.getBoundingClientRect().height < ${MIN_TAP})
            .map((e) => e.dataset.testid || e.textContent),
        }
      })()`)
      check(`NFR1 ${name}: no sideways scroll at ${WIDTH} px`, scroll <= WIDTH && wide.length === 0,
        `content ${scroll} px${wide.length ? `, too wide: ${wide.slice(0, 3)}` : ''}`)
      check(`NFR1 ${name}: controls at least ${MIN_TAP} px high`, small.length === 0, small.slice(0, 3).join(', '))
    },
    async picture(name) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      await writeFile(path.join(HERE, `screen-${name}.png`), Buffer.from(data, 'base64'))
    },
    async close() {
      const exited = new Promise((resolve) => chrome.once('exit', resolve))
      await Promise.race([send('Browser.close'), exited])
      await exited
    },
  }
  await send('Page.enable')
  await send('Network.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: 740, deviceScaleFactor: 2, mobile: true,
  })
  await go('Page.navigate', { url })
  return page
}

const MINS = [1, 16, 31, 46, 61]
/** Every card shares row 1 (1, 16, 31, 46, 61); the other rows vary with `offset`. */
function numbers(offset) {
  return Array.from({ length: 25 }, (_, square) => {
    if (square === 12) return null
    const row = Math.floor(square / 5)
    return MINS[square % 5] + (row === 0 ? 0 : row + offset)
  })
}

async function addCard(page, offset) {
  await page.click('card-list-add-button')
  for (const [square, number] of numbers(offset).entries()) {
    if (number !== null) await page.type(`card-editor-square-${square}`, number)
  }
  await page.click('card-editor-save-button')
}

try {
  await rm(PROFILE, { recursive: true, force: true })
  server = await preview({ root: ROOT, logLevel: 'error', preview: { port: 4179, host: '127.0.0.1' } })
  const url = server.resolvedUrls.local[0]
  let page = await openBrowser(url)

  await page.fits('empty match screen')
  await page.click('card-list-add-button')
  await page.click('card-editor-save-button')
  check('FR1.3 an empty card is refused', (await page.text('card-editor-errors')).includes('not saved'))
  await page.fits('card editor with errors')
  await page.click('card-editor-cancel-button')
  await addCard(page, 0)
  await addCard(page, 5)
  check('FR1.1 cards get IDs 1 and 2', (await page.has('card-1')) && (await page.has('card-2')))

  for (const number of [1, 16, 31, 46]) await page.enter(number)
  check('FR3.1 a drawn number is marked on both cards',
    (await page.text('card-1-square-0')).includes('marked') && (await page.text('card-2-square-0')).includes('marked'))
  check('FR3.5 cards and way to win are locked during a match',
    (await page.disabled('card-list-add-button')) && (await page.disabled('match-panel-change-rule-button')))
  await page.enter(46)
  check('FR3.2 a repeated number is refused', (await page.text('match-panel-problem')).includes('already entered'))
  await page.click('match-panel-new-match-button')
  check('FR5.3 new match asks first during a match', await page.has('confirm-dialog'))
  await page.fits('confirmation')
  await page.click('confirm-dialog-cancel-button')
  check('FR4.1 no BINGO one number early', !(await page.text('match-panel-announcement')).includes('BINGO'))
  await page.enter(61)
  const announcement = await page.text('match-panel-announcement')
  check('FR4.2 BINGO names both winning cards', announcement.includes('BINGO') && announcement.includes('1 and 2'), announcement)
  check('FR4.3 no more numbers after BINGO', await page.disabled('match-panel-number-input'))
  check('FR4.4 winning squares are highlighted', (await page.text('card-1-square-4')).includes('winning'))
  await page.fits('BINGO screen')
  await page.evaluate('window.scrollTo(0, 0)')
  await page.picture('bingo')
  await page.click('drawn-number-61-remove-button')
  check('FR3.4 removing the last number continues the match',
    !(await page.text('match-panel-announcement')).includes('BINGO') && !(await page.disabled('match-panel-number-input')))

  await page.reload()
  check('NFR2 match is kept after a reload', (await page.has('card-2')) && (await page.has('drawn-number-46')))
  await page.close()
  page = await openBrowser(url)
  check('NFR2 match is kept after closing the browser', (await page.has('card-2')) && (await page.has('drawn-number-46')))

  await page.click('match-panel-new-match-button')
  await page.click('confirm-dialog-confirm-button')
  check('FR5.1 new match keeps cards and clears numbers', (await page.has('card-2')) && !(await page.has('drawn-number-46')))
  await page.click('match-panel-change-rule-button')
  await page.click('rule-picker-hits-option')
  await page.fits('how to win, hits')
  await page.click('rule-picker-custom-option')
  await page.fits('how to win, draw your own')
  await page.click('rule-picker-square-0')
  await page.click('rule-picker-square-4')
  await page.picture('draw-shape')
  await page.click('rule-picker-save-button')
  await page.enter(1)
  await page.enter(61)
  check('FR2.5 a drawn shape wins', (await page.text('match-panel-announcement')).includes('BINGO'))
  await page.click('match-panel-new-match-button')
  check('FR5.2 new match keeps the way to win', (await page.text('match-panel-rule')).includes('own shape'))

  // 200 cards that all win on the same number, on a processor slowed 4 times.
  const cards = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, numbers: numbers(i % 11) }))
  const saved = { cards, nextCardId: 201, rule: { kind: 'horizontal' }, drawn: [] }
  await page.evaluate(`localStorage.setItem('bingo-cards:v1', ${JSON.stringify(JSON.stringify(saved))})`)
  await page.reload()
  await page.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const times = []
  for (const number of [1, 16, 31, 46, 61]) {
    await page.type('match-panel-number-input', number)
    times.push(await page.evaluate(`new Promise((resolve) => {
      const start = performance.now()
      document.querySelector('[data-testid="match-panel-enter-button"]').click()
      requestAnimationFrame(() => setTimeout(() => resolve(performance.now() - start)))
    })`))
  }
  const won = (await page.text('match-panel-announcement')).includes('200')
  const slowest = Math.round(Math.max(...times))
  check('NFR3 200 cards: marks and BINGO within 1 second, 4x slower processor', won && slowest <= LIMIT_MS,
    `each number: ${times.map(Math.round).join(', ')} ms`)
  await page.fits('200 winning cards')

  const outside = [...requests].filter((r) => /^(https?|wss?):/.test(r) && !r.startsWith(url))
  check('NFR4 the page contacts nothing but its own files', requests.size > 0 && outside.length === 0, outside.join(', '))
  check('No errors in the page', pageErrors.length === 0, pageErrors.join('; '))
  console.log(`Chrome: ${await page.evaluate('navigator.userAgent')}`)
  await page.close()
} catch (error) {
  check('The run finished', false, error.stack)
} finally {
  clearTimeout(watchdog)
  chrome?.kill()
  await server?.close()
  await rm(PROFILE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`${results.filter(Boolean).length} passed, ${results.filter((r) => !r).length} failed`)
process.exit(results.every(Boolean) ? 0 : 1)
