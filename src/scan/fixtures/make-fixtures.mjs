// Makes the card pictures that the accuracy test reads, with Google Chrome.
//
//   node src/scan/fixtures/make-fixtures.mjs
//
// Needs Node 22 and Google Chrome with the Arial, Times New Roman and Verdana
// fonts. Set CHROME to its path when it is not in the usual place on a Mac. The
// pictures are meant to be realistic: never change them to make a test pass.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PROFILE = fileURLToPath(new URL('../../../node_modules/.fixture-chrome', import.meta.url))

const SIZE = 600
/** Where the camera screen's 5x5 frame is in each picture. */
const FRAME = { left: 50, top: 50, width: 500, height: 500 }

/** The pictures the accuracy test reads. `seed` picks the numbers and the noise. */
const FIXTURES = [
  { name: 'clean', seed: 1, font: 'Arial', degrees: 0, blur: 0.5, darkest: 0.95, noise: 2 },
  { name: 'serif', seed: 2, font: 'Times New Roman', degrees: 0, blur: 0.5, darkest: 0.9, noise: 2 },
  { name: 'crooked', seed: 3, font: 'Arial', degrees: 2.5, blur: 1.2, darkest: 0.55, noise: 4 },
  {
    name: 'coloured',
    seed: 4,
    font: 'Verdana',
    degrees: -1,
    blur: 0.8,
    darkest: 0.8,
    noise: 3,
    coloured: true,
  },
]

/** Runs inside Chrome: draws one card and returns its brightness values as base64. */
function drawCard({ size, frame, card }) {
  let state = card.seed
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  const numbers = Array(25).fill(null)
  for (let column = 0; column < 5; column++) {
    const range = Array.from({ length: 15 }, (_, i) => column * 15 + 1 + i)
    for (let row = 0; row < 5; row++) {
      const [number] = range.splice(Math.floor(random() * range.length), 1)
      if (row !== 2 || column !== 2) numbers[row * 5 + column] = number
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.fillStyle = '#8a7a66'
  context.fillRect(0, 0, size, size)
  context.translate(size / 2, size / 2)
  context.rotate((card.degrees * Math.PI) / 180)
  context.translate(-size / 2, -size / 2)
  context.filter = `blur(${card.blur}px)`

  // The paper, with the letters above the grid, as on a real card.
  const share = frame.width / 5
  context.fillStyle = '#fbfaf5'
  context.fillRect(frame.left - 25, frame.top - 200, frame.width + 50, frame.height + 225)
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  const write = (text, column, row, fontSize) => {
    context.font = `bold ${fontSize}px "${card.font}"`
    const { actualBoundingBoxAscent: ascent } = context.measureText('0')
    const x = frame.left + (column + 0.5) * share
    const y = frame.top + (row + 0.5) * share + ascent / 2
    context.fillText(text, x, y)
  }
  for (let column = 0; column < 5; column++) {
    context.fillStyle = card.coloured ? '#b3261e' : '#1a1a1a'
    write('BINGO'[column], column, -1, 0.8 * share)
  }
  for (let square = 0; square < 25; square++) {
    const column = square % 5
    const row = Math.floor(square / 5)
    const left = frame.left + column * share
    const top = frame.top + row * share
    const isDark = card.coloured && square % 2 === 1
    if (card.coloured) {
      context.fillStyle = isDark ? '#1f4e9c' : '#ffe9a8'
      context.fillRect(left, top, share, share)
    }
    context.strokeStyle = '#1a1a1a'
    context.lineWidth = 0.025 * share
    context.strokeRect(left, top, share, share)
    context.fillStyle = isDark ? '#ffffff' : card.coloured ? '#b3261e' : '#1a1a1a'
    if (numbers[square] === null) write('FREE', column, row, 0.28 * share)
    else write(String(numbers[square]), column, row, 0.62 * share)
  }
  context.filter = 'none'
  context.resetTransform()

  // The light falls off from the top left corner to the bottom right one.
  const pixels = context.getImageData(0, 0, size, size).data
  let bytes = ''
  for (let i = 0; i < size * size; i++) {
    const [red, green, blue] = pixels.subarray(4 * i, 4 * i + 3)
    const grey = 0.299 * red + 0.587 * green + 0.114 * blue
    const distance = ((i % size) + Math.floor(i / size)) / (2 * size)
    const light = 1 - (1 - card.darkest) * distance
    const noise = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    const value = grey * light + noise * card.noise
    // Steps of 4 keep the files small, and are finer than a camera's own noise.
    bytes += String.fromCharCode(4 * Math.min(Math.max(Math.round(value / 4), 0), 63))
  }
  return { numbers, pixels: btoa(bytes) }
}

async function openChrome() {
  rmSync(PROFILE, { recursive: true, force: true })
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${PROFILE}`,
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  let failure = null
  chrome.on('error', (error) => (failure = error))
  const portFile = `${PROFILE}/DevToolsActivePort`
  for (let i = 0; i < 150 && !existsSync(portFile) && !failure; i++) await wait(100)
  if (failure || !existsSync(portFile)) {
    chrome.kill()
    throw new Error(`Google Chrome did not start from ${CHROME}.`, { cause: failure })
  }
  await wait(200)
  const [port] = readFileSync(portFile, 'utf8').split('\n')
  return { chrome, port }
}

/** Draws cards and returns each one's numbers and picture, as `{ numbers, pixels }`. */
export async function renderCards(cards) {
  const { chrome, port } = await openChrome()
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    const page = targets.find((target) => target.type === 'page')
    const socket = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      socket.onopen = resolve
      socket.onerror = () => reject(new Error('Google Chrome refused the connection.'))
    })
    const rendered = []
    for (const [id, card] of cards.entries()) {
      const input = JSON.stringify({ size: SIZE, frame: FRAME, card })
      const reply = new Promise((resolve) => {
        socket.onmessage = ({ data }) => resolve(JSON.parse(data))
      })
      const expression = `(${drawCard})(${input})`
      socket.send(
        JSON.stringify({
          id: id + 1,
          method: 'Runtime.evaluate',
          params: { expression, returnByValue: true },
        }),
      )
      const { result } = await reply
      if (!result || result.exceptionDetails) {
        throw new Error(`The card could not be drawn: ${JSON.stringify(result)}`)
      }
      const { numbers, pixels } = result.result.value
      rendered.push({ numbers, pixels: Buffer.from(pixels, 'base64') })
    }
    socket.close()
    return rendered
  } finally {
    const closed = new Promise((resolve) => chrome.once('exit', resolve))
    chrome.kill()
    await closed
    rmSync(PROFILE, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rendered = await renderCards(FIXTURES)
  const cards = rendered.map(({ numbers, pixels }, i) => {
    const header = Buffer.from(`P5\n${SIZE} ${SIZE}\n255\n`)
    const file = new URL(`${FIXTURES[i].name}.pgm.gz`, import.meta.url)
    writeFileSync(file, gzipSync(Buffer.concat([header, pixels]), { level: 9 }))
    return { name: FIXTURES[i].name, frame: FRAME, numbers }
  })
  writeFileSync(new URL('cards.json', import.meta.url), `${JSON.stringify(cards, null, 2)}\n`)
}
