// Checks the published app with installed Google Chrome at 360 px wide, without ever accepting the banner.
// Chrome cannot reach any address but the app's own, so a mistake here could not be counted as a visit.
// Compares the published files with `dist/`, so build the published version first (npm run build).
// Exits 1 if any check fails.
import { spawn } from 'node:child_process'
import { readdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../..')
const DIST = path.join(ROOT, 'dist')
const WORK = path.join(ROOT, 'node_modules/.live-check')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const HOST = 'fredericomachado.github.io'
const APP = `https://${HOST}/bingo/`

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

try {
  const files = (await readdir(DIST, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(DIST, path.join(entry.parentPath, entry.name)))
  const differ = (await Promise.all(files.map(async (name) => {
    const response = await fetch(APP + (name === 'index.html' ? '' : name))
    const same = response.ok && Buffer.from(await response.arrayBuffer()).equals(await readFile(path.join(DIST, name)))
    return same ? null : `${name} ${response.status}`
  }))).filter(Boolean)
  check(`All ${files.length} published files are the same as in the local build`, differ.length === 0, differ.join())

  await rm(WORK, { recursive: true, force: true })
  chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${WORK}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE ${HOST}`, 'about:blank',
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
  const outside = []
  const errors = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    } else if (message.method === 'Network.requestWillBeSent') {
      const { url } = message.params.request
      if (/^(https?|wss?):/.test(url) && !url.startsWith(APP)) outside.push(url)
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
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const q = (id) => `document.querySelector('[data-testid="${id}"]')`
  const has = (id) => evaluate(`${q(id)} !== null`)
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const until = async (id) => {
    const end = Date.now() + 10_000
    while (!(await evaluate(`!window.isOld && ${q(id)} !== null`).catch(() => false))) {
      if (Date.now() > end) throw new Error(`Waited too long for ${id}`)
      await pause(20)
    }
  }
  const click = async (id) => {
    await until(id)
    await evaluate(`${q(id)}.click()`)
    await pause(60)
  }

  await Promise.all(['Page.enable', 'Runtime.enable', 'Network.enable'].map((method) => send(method)))
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: APP })
  await until('card-list-add-button')
  await pause(300)
  check('FR1.1 a new visitor sees the banner', await has('consent-banner'))
  check('NFR3 no sideways scroll at 360 px', await evaluate('document.documentElement.scrollWidth <= 360'))
  await click('app-privacy-button')
  check('FR3.1 the privacy page opens and says nothing is counted yet',
    (await evaluate(`${q('privacy-page-choice')}.textContent`)).includes('Nothing is counted'))
  await click('privacy-page-back-button')
  await click('consent-banner-refuse-button')
  await evaluate('window.isOld = true')
  await send('Page.reload')
  await until('card-list-add-button')
  await pause(300)
  check('FR1.3 after refusing, the banner stays away', !(await has('consent-banner')))
  check('FR1.2 nothing is asked from outside and no cookie is set',
    outside.length === 0 && (await evaluate('document.cookie')) === '', outside.join())
  check('No errors in the page', errors.length === 0, errors.join('; '))
  console.log(`Chrome: ${await evaluate('navigator.userAgent')}`)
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
