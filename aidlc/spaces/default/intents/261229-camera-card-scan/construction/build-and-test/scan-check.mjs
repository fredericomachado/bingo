// Scans the test cards in the built app with installed Google Chrome at 360 px wide.
// Chrome gets a simulated camera that shows a card picture from src/scan/fixtures/.
// Needs `dist/` (npm run build). Uses its own Chrome profiles and installs nothing.
// Exits 1 if any check fails.
// With an address, such as https://name.github.io, it scans the published app there instead of `dist/`.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../../../..')
const DIST = path.join(ROOT, 'dist')
const FIXTURES = path.join(ROOT, 'src/scan/fixtures')
const WORK = path.join(ROOT, 'node_modules/.scan-check')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const LIVE = process.argv[2]
const WIDTH = 360
const MIN_TAP = 44
const MIN_RIGHT = 22
const LIMIT_MS = 10_000
const CARDS = JSON.parse(readFileSync(path.join(FIXTURES, 'cards.json'), 'utf8'))
const NEWEST_CORE = 'tesseract-core-relaxedsimd-lstm.wasm.js'

const results = []
function check(name, pass, detail = '') {
  results.push(pass)
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  [${detail}]`}`)
}

const browsers = new Set()
const watchdog = setTimeout(() => {
  console.error('FAIL  gave up after 90 seconds')
  browsers.forEach((chrome) => chrome.kill())
  process.exit(1)
}, 90_000)

/** Writes a one-picture video for the simulated camera: the card in the middle, 800x600. */
async function writeVideo(name) {
  const file = gunzipSync(await readFile(path.join(FIXTURES, `${name}.pgm.gz`)))
  const pixels = file.subarray(file.length - 600 * 600)
  const light = Buffer.alloc(800 * 600, 110)
  for (let y = 0; y < 600; y++) pixels.copy(light, y * 800 + 100, y * 600, (y + 1) * 600)
  const colour = Buffer.alloc(2 * 400 * 300, 128)
  const video = path.join(WORK, `${name}.y4m`)
  await writeFile(video, Buffer.concat([
    Buffer.from('YUV4MPEG2 W800 H600 F10:1 Ip A1:1 C420\nFRAME\n'), light, colour,
  ]))
  return video
}

/** Serves the build from a sub-folder, as GitHub Pages does. `core` replaces the newest engine. */
async function serve(core = NEWEST_CORE) {
  if (LIVE) return { server: { close() {} }, down: new Set(), origin: LIVE }
  const down = new Set()
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
  const server = createServer(async (request, response) => {
    const name = new URL(request.url, 'http://x').pathname.replace(/^\/bingo\//, '') || 'index.html'
    if ([...down].some((part) => name.includes(part))) return request.socket.destroy()
    try {
      const body = await readFile(path.join(DIST, name.replace(NEWEST_CORE, core)))
      const type = types[path.extname(name)] ?? 'application/octet-stream'
      response.writeHead(200, { 'Content-Type': type }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, down, origin: `http://127.0.0.1:${server.address().port}` }
}

async function openBrowser(label, origin, video, permission) {
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(WORK, label)}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  browsers.add(chrome)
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
  const requests = []
  const errors = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    } else if (message.method === 'Network.requestWillBeSent') {
      requests.push(message.params.request)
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
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    }
    return result.value
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const page = {
    send, evaluate, requests, errors,
    has: (id) => evaluate(`${q(id)} !== null`),
    text: (id) => evaluate(`${q(id)}?.textContent ?? ''`),
    click: (id) => evaluate(`${q(id)}.click()`),
    async until(what, expression, limit = 30_000) {
      const end = Date.now() + limit
      while (!(await evaluate(expression))) {
        if (Date.now() > end) throw new Error(`Waited too long for ${what}`)
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
    },
    async openScanner() {
      if (await page.has('card-list-add-button')) await page.click('card-list-add-button')
      await page.until('the editor', `${q('card-editor-scan-button')} !== null`)
      await page.click('card-editor-scan-button')
    },
    live: () => page.until('the live view', `${q('card-scanner-take-button')}?.disabled === false`),
    problem: async () => {
      await page.until('a problem', `!!${q('card-scanner-problem')}?.textContent`)
      return page.text('card-scanner-problem')
    },
    /** Takes the picture, waits for the numbers, and gives the time that took. */
    async take() {
      const start = Date.now()
      await page.click('card-scanner-take-button')
      await page.until('the numbers', `${q('card-editor-check')} !== null`)
      return Date.now() - start
    },
    squares: () => evaluate(`Array.from({ length: 25 }, (_, i) => {
      const e = document.querySelector('[data-testid="card-editor-square-' + i + '"]')
      return e && { value: e.value, unsure: e.classList.contains('unsure'), colour: getComputedStyle(e).backgroundColor }
    })`),
    async fits(name) {
      const { scroll, wide, small } = await evaluate(`(() => {
        const shown = (e) => e.getClientRects().length > 0
        return {
          scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          wide: [...document.body.querySelectorAll('*')].filter((e) => shown(e) &&
            e.getBoundingClientRect().right > ${WIDTH} + 0.5).map((e) => e.className || e.tagName),
          small: [...document.querySelectorAll('button, input')].filter((e) => shown(e) &&
            e.getBoundingClientRect().height < ${MIN_TAP}).map((e) => e.dataset.testid),
        }
      })()`)
      check(`NFR9 ${name}: no sideways scroll at ${WIDTH} px, controls at least ${MIN_TAP} px high`,
        scroll <= WIDTH && wide.length === 0 && small.length === 0, [...wide, ...small].slice(0, 3).join(', '))
    },
    async picture(name) {
      if (LIVE) return
      await evaluate('window.scrollTo(0, 0)')
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      await writeFile(path.join(HERE, `screen-${name}.png`), Buffer.from(data, 'base64'))
    },
    async close() {
      const exited = new Promise((resolve) => chrome.once('exit', resolve))
      await Promise.race([send('Browser.close'), exited])
      await exited
      browsers.delete(chrome)
    },
  }
  await Promise.all(['Page.enable', 'Network.enable', 'Runtime.enable'].map((method) => send(method)))
  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: 740, deviceScaleFactor: 2, mobile: true,
  })
  await send('Browser.setPermission', { origin, permission: { name: 'camera' }, setting: permission })
  // Keeps every camera stream, to see whether the app turns it off.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.streams = []
      const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async (wish) => {
        const stream = await open(wish)
        window.streams.push(stream)
        return stream
      }`,
  })
  await send('Page.navigate', { url: `${origin}/bingo/` })
  await page.until('the app', `${q('card-list-add-button')} !== null`)
  return page
}

const CAMERAS_OFF = `window.streams.length > 0 &&
  window.streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended'))`

function count(squares, card) {
  const wrong = card.numbers.flatMap((number, square) => {
    if (number === null || squares[square].value === String(number)) return []
    return `${number} as "${squares[square].value}" ${squares[square].unsure ? 'yellow' : 'NOT YELLOW'}`
  })
  const unsure = squares.filter((s) => s?.unsure).length
  return { right: 24 - wrong.length, unsure, wrong }
}

/** Reads one card with one of the three published engines. */
async function scanCard(name, core, videos) {
  const card = CARDS.find((c) => c.name === name)
  const { server, origin } = await serve(core)
  const page = await openBrowser(`${name}-${core}`, origin, videos[name], 'granted')
  await page.openScanner()
  await page.live()
  const ms = await page.take()
  const { right, unsure, wrong } = count(await page.squares(), card)
  const engine = core.replace(/tesseract-core-?|-?lstm\.wasm\.js/g, '') || 'plain'
  check(`NFR7 ${name} card, ${engine} engine: at least ${MIN_RIGHT} of 24 right`, right >= MIN_RIGHT,
    `${right} right, ${unsure} yellow${wrong.length ? `, ${wrong.join('; ')}` : ''}`)
  check(`NFR8 ${name} card, ${engine} engine: within 10 s on this Mac, loading included`, ms <= LIMIT_MS, `${ms} ms`)
  await page.close()
  server.close()
}

/** The whole way: open, scan, correct, save, and what the app leaves behind. */
async function wholeWay(videos) {
  const { server, origin } = await serve()
  const page = await openBrowser('whole', origin, videos.serif, 'granted')
  const isReading = ({ url }) => url.includes('/ocr/')
  check('NFR6 opening the app loads no reading files', !page.requests.some(isReading), `${page.requests.length} requests`)

  await page.openScanner()
  await page.live()
  await page.fits('scanner')
  await page.picture('scanner')
  await page.click('card-scanner-cancel-button')
  await page.until('the editor', `document.querySelector('[data-testid="card-editor"]') !== null`)
  check('FR6.2 cancel leaves the squares empty and turns the camera off',
    (await page.squares()).every((s) => !s || s.value === '') && (await page.evaluate(CAMERAS_OFF)))
  await page.fits('card editor')

  await page.openScanner()
  await page.live()
  await page.take()
  check('NFR5 the camera is off after the picture', await page.evaluate(CAMERAS_OFF))
  const card = CARDS.find((c) => c.name === 'serif')
  const squares = await page.squares()
  const { unsure } = count(squares, card)
  const colours = new Set(squares.filter((s) => s?.unsure).map((s) => s.colour))
  check('FR7.2 unsure squares look yellow', unsure > 0 && [...colours].join() === 'rgb(255, 209, 102)', `${unsure} of 24`)
  check('FR7.5 the message says how many to check', (await page.text('card-editor-check')).includes(`${unsure} yellow`),
    await page.text('card-editor-check'))
  await page.fits('card editor after a scan')
  await page.picture('after-scan')

  const square = squares.findIndex((s) => s?.unsure)
  await page.evaluate(`(() => {
    const e = document.querySelector('[data-testid="card-editor-square-${square}"]'); e.focus(); e.select() })()`)
  await page.send('Input.insertText', { text: String(card.numbers[square]) === '27' ? '28' : '27' })
  const changed = (await page.squares())[square]
  check('FR7.3 a yellow square can be changed and loses its yellow', !changed.unsure && changed.value !== squares[square].value,
    `${squares[square].value} to ${changed.value}`)
  await page.click('card-editor-save-button')
  await page.until('the saved card', `document.querySelector('[data-testid="card-1"]') !== null`)
  const left = await page.evaluate(`(async () => ({
    keys: Object.keys(localStorage), saved: JSON.parse(localStorage['bingo-cards:v1']).cards[0].numbers,
    databases: (await indexedDB.databases()).length, caches: (await caches.keys()).length }))()`)
  const expected = card.numbers.map((n, i) => (i === square ? Number(changed.value) : n))
  check('FR7.4 the corrected card is saved', JSON.stringify(left.saved) === JSON.stringify(expected))
  check('NFR5 only the cards are stored', left.keys.join() === 'bingo-cards:v1' && left.databases + left.caches === 0,
    left.keys.join())
  const foreign = page.requests.filter(({ url, method }) =>
    /^(https?|wss?):/.test(url) && (method !== 'GET' || !url.startsWith(origin)))
  check('NFR5 NFR6 only downloads from the app\'s own site', page.requests.some(isReading) && foreign.length === 0,
    `${page.requests.length} requests`)
  check('No errors in the page', page.errors.length === 0, page.errors.join('; '))
  console.log(`Chrome: ${await page.evaluate('navigator.userAgent')}`)
  await page.close()
  server.close()
}

async function whenRefused(videos) {
  const { server, origin } = await serve()
  const refused = await openBrowser('refused', origin, videos.clean, 'denied')
  await refused.openScanner()
  const message = await refused.problem()
  check('FR8.1 a refused camera is explained', message.includes('not allowed'), message)
  await refused.fits('refused camera')
  await refused.click('card-scanner-cancel-button')
  check('FR8.1 the numbers can still be typed', await refused.has('card-editor-square-0'))
  await refused.close()
  server.close()
}

/** Cuts the connection for one file, as with no internet, then brings it back. */
async function whenDownloadFails(what, file, videos) {
  const { server, down, origin } = await serve()
  const page = await openBrowser(`down-${what}`, origin, videos.clean, 'granted')
  down.add(file)
  await page.openScanner()
  await page.live()
  await page.click('card-scanner-take-button')
  const message = await page.problem()
  check(`FR8.2 a failed download of the ${what} is explained`, message.includes('could not be downloaded'))
  down.clear()
  await page.click('card-scanner-retry-button')
  await page.live()
  await page.take()
  const { right } = count(await page.squares(), CARDS.find((c) => c.name === 'clean'))
  check(`FR8.2 trying again works after the ${what} failed`, right >= MIN_RIGHT, `${right} of 24`)
  await page.close()
  server.close()
}

try {
  await rm(WORK, { recursive: true, force: true })
  await mkdir(WORK, { recursive: true })
  const videos = {}
  for (const { name } of CARDS) videos[name] = await writeVideo(name)
  await Promise.all([wholeWay(videos), whenRefused(videos)])
  // Failed downloads and the engines for older phones need a server that this check controls.
  if (!LIVE) {
    await Promise.all([
      whenDownloadFails('app part', 'assets/src-', videos),
      whenDownloadFails('worker', 'worker.min.js', videos),
      whenDownloadFails('engine', 'tesseract-core', videos),
      whenDownloadFails('trained data', 'traineddata', videos),
    ])
  }
  // The three engines are for newer and older phones; each reads the hardest picture.
  await Promise.all([
    scanCard('clean', NEWEST_CORE, videos),
    scanCard('coloured', NEWEST_CORE, videos),
  ])
  await Promise.all([
    scanCard('crooked', NEWEST_CORE, videos),
    ...(LIVE ? [] : [
      scanCard('crooked', 'tesseract-core-simd-lstm.wasm.js', videos),
      scanCard('crooked', 'tesseract-core-lstm.wasm.js', videos),
    ]),
  ])
} catch (error) {
  check('The run finished', false, error.stack)
} finally {
  clearTimeout(watchdog)
  browsers.forEach((chrome) => chrome.kill())
  await rm(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`${results.filter(Boolean).length} passed, ${results.filter((r) => !r).length} failed`)
process.exit(results.every(Boolean) ? 0 : 1)
