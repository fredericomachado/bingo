// Checks card numbers in the built app with installed Google Chrome at 360 px wide.
// Needs `dist/` (npm run build). Uses its own Chrome profile and installs nothing.
// Exits 1 if any check fails.
// With an address, such as https://name.github.io, it checks the published app there instead of `dist/`.
import { spawn } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../../../..')
const DIST = path.join(ROOT, 'dist')
const WORK = path.join(ROOT, 'node_modules/.card-number-check')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const LIVE = process.argv[2]
const KEY = 'bingo-cards:v1'

const results = []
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

/** Serves the build from a sub-folder, as GitHub Pages does. */
async function serve() {
  if (LIVE) return LIVE
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
  server = createServer(async (request, response) => {
    const name = new URL(request.url, 'http://x').pathname.replace(/^\/bingo\//, '') || 'index.html'
    try {
      const body = await readFile(path.join(DIST, name))
      response.writeHead(200, { 'Content-Type': types[path.extname(name)] ?? 'application/octet-stream' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${server.address().port}`
}

async function openPage(origin) {
  chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${WORK}`,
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
  const errors = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.text)
    }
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
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const page = {
    errors, evaluate,
    text: (id) => evaluate(`${q(id)}?.textContent ?? ''`),
    has: (id) => evaluate(`${q(id)} !== null`),
    async until(what, expression) {
      const end = Date.now() + 10_000
      while (!(await evaluate(expression))) {
        if (Date.now() > end) throw new Error(`Waited too long for ${what}`)
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
    },
    async click(id) {
      await page.until(id, `${q(id)} !== null`)
      await evaluate(`${q(id)}.click()`)
      await evaluate('new Promise((resolve) => setTimeout(resolve, 50))')
    },
    /** Replaces a field's text through real keyboard input. */
    async type(id, text) {
      await page.until(id, `${q(id)} !== null`)
      await evaluate(`(() => { const e = ${q(id)}; e.focus(); e.select() })()`)
      await send('Input.insertText', { text })
    },
    async load(state) {
      if (state) await evaluate(`localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(state))})`)
      // `navigate` alone could find the old page still there.
      await evaluate('window.isOld = true')
      await send('Page.reload')
      await page.until('the app', `!window.isOld && ${q('card-list-add-button')} !== null`)
    },
    saved: () => evaluate(`JSON.parse(localStorage.getItem('${KEY}'))`),
    async picture(name) {
      if (LIVE) return
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      await writeFile(path.join(HERE, `screen-${name}.png`), Buffer.from(data, 'base64'))
    },
    async close() {
      const exited = new Promise((resolve) => chrome.once('exit', resolve))
      await Promise.race([send('Browser.close'), exited])
      await exited
    },
  }
  await Promise.all(['Page.enable', 'Runtime.enable'].map((method) => send(method)))
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: `${origin}/bingo/` })
  await page.until('the app', `${q('card-list-add-button')} !== null`)
  return page
}

/** A valid card; each `shift` from 0 to 10 gives other numbers. */
const card = (shift) => Array.from({ length: 25 }, (_, square) =>
  square === 12 ? null : (square % 5) * 15 + Math.floor(square / 5) + 1 + shift)
/** The format the version before this change saves. */
const threeCards = (drawn = []) => ({
  cards: [1, 2, 3].map((id) => ({ id, numbers: card(id - 1) })),
  nextCardId: 4, rule: { kind: 'horizontal' }, drawn,
})
const WINS_CARD_1 = card(0).slice(0, 5)
const ids = (state) => state.cards.map((c) => c.id).join()

try {
  await rm(WORK, { recursive: true, force: true })
  await mkdir(WORK, { recursive: true })
  const page = await openPage(await serve())

  await page.load(threeCards())
  check('NFR1 cards saved by the earlier version load', !(await page.has('app-load-problem')) &&
    (await page.has('card-1')) && (await page.has('card-3')))

  await page.click('card-3-edit-button')
  const field = await page.evaluate(`(() => {
    const e = document.querySelector('[data-testid="card-editor-number-input"]')
    return { value: e.value, mode: e.inputMode, label: e.labels[0].textContent.trim(),
      height: e.getBoundingClientRect().height,
      wide: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }
  })()`)
  check('FR1.1 NFR2 the field is labelled, filled in, and opens a number keypad',
    field.value === '3' && field.label === 'Card number' && field.mode === 'numeric', JSON.stringify(field))
  check('NFR2 the field is at least 48 px high, with no sideways scroll', field.height >= 48 && field.wide <= 360)
  await page.picture('card-form')

  await page.type('card-editor-number-input', '2')
  await page.click('card-editor-save-button')
  const taken = await page.text('card-editor-errors')
  check('FR1.3 a taken number is refused and nothing is saved',
    taken.includes('Another card already has number 2.') && ids(await page.saved()) === '1,2,3', taken)
  await page.evaluate(`document.querySelector('[data-testid="card-editor-errors"]').scrollIntoView({ block: 'end' })`)
  await page.picture('taken-number')
  for (const wrong of ['', '0', '1000000', '2.5', 'abc']) {
    await page.type('card-editor-number-input', wrong || ' ')
    await page.click('card-editor-save-button')
    check(`FR1.4 "${wrong}" is refused`, (await page.text('card-editor-errors')).includes('from 1 to 999999'))
  }

  await page.type('card-editor-number-input', '27')
  await page.click('card-editor-save-button')
  await page.until('card 27', `document.querySelector('[data-testid="card-27"]') !== null`)
  const renumbered = await page.saved()
  check('FR1.1 card 3 becomes card 27 with the same squares', ids(renumbered) === '1,2,27' &&
    JSON.stringify(renumbered.cards[2].numbers) === JSON.stringify(card(2)))
  await page.load()
  check('FR1.1 the new number is still there after a reload', await page.has('card-27'))

  await page.click('card-list-add-button')
  const suggested = await page.evaluate(`document.querySelector('[data-testid="card-editor-number-input"]').value`)
  check('FR1.7 the next suggestion is higher than every number', suggested === '28', suggested)
  await page.type('card-editor-number-input', '3')
  for (const [square, number] of card(5).entries()) {
    if (number !== null) await page.type(`card-editor-square-${square}`, String(number))
  }
  await page.click('card-editor-save-button')
  await page.until('card 3', `document.querySelector('[data-testid="card-3"]') !== null`)
  check('FR1.2 a new card is saved with a typed number', ids(await page.saved()) === '1,2,27,3')

  await page.load(threeCards(WINS_CARD_1))
  await page.click('card-1-edit-button')
  await page.type('card-editor-number-input', '41')
  await page.click('card-editor-save-button')
  const bingo = await page.text('match-panel-announcement')
  check('FR1.5 after a BINGO, a number-only change asks nothing and keeps it',
    !(await page.has('confirm-dialog')) && bingo.includes('41') &&
    (await page.saved()).drawn.length === 5, bingo)
  await page.click('card-41-edit-button')
  await page.type('card-editor-square-0', '15')
  await page.click('card-editor-save-button')
  check('FR1.5 changing a square after a BINGO still asks first', await page.has('confirm-dialog'))

  await page.load(threeCards([75]))
  check('FR1.6 cards are locked during a match',
    await page.evaluate(`document.querySelector('[data-testid="card-1-edit-button"]').disabled`))
  check('No errors in the page', page.errors.length === 0, page.errors.join('; '))
  console.log(`Chrome: ${await page.evaluate('navigator.userAgent')}`)
  await page.close()
} catch (error) {
  check('The run finished', false, error.stack)
} finally {
  clearTimeout(watchdog)
  chrome?.kill()
  server?.close()
  await rm(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`${results.filter(Boolean).length} passed, ${results.filter((r) => !r).length} failed`)
process.exit(results.every(Boolean) ? 0 : 1)
