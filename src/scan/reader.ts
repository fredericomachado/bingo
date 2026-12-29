import type { Worker, WorkerOptions } from 'tesseract.js'
import { CENTRE } from '../domain/card'
import { cleanSquare, encodePicture, type Picture } from './picture'
import type { Reading } from './result'

export type ReadOutcome =
  | { ok: true; readings: Reading[] }
  | { ok: false; reason: 'load-failed' | 'read-failed' }

export interface CardReader {
  /** Reads the 25 squares from `splitSquares`. The centre is free, so it is not read. */
  read: (squares: readonly Picture[]) => Promise<ReadOutcome>
  /** Stops any download or reading and frees the memory. The reader cannot be used again. */
  close: () => void
}

/** Where Tesseract.js finds its worker script, its engine and its trained data. */
export type ReadingFiles = Pick<Partial<WorkerOptions>, 'workerPath' | 'corePath' | 'langPath'>

/** How long one download may take. The largest, 3 MB, needs 40 seconds at 0.6 Mbit/s. */
export const LOAD_PATIENCE_MS = 90_000
/** How long one square may take. A phone needs well under a second. */
export const READ_PATIENCE_MS = 20_000

const BLANK: Reading = { text: '', confidence: 0 }

/** The files published with the app. A worker needs whole addresses, not relative ones. */
function siteFiles(): ReadingFiles {
  const folder = new URL('ocr', document.baseURI).href
  return { workerPath: `${folder}/worker.min.js`, corePath: folder, langPath: folder }
}

/**
 * Waits for a task, but gives up when `signal` aborts, or when the task shows no
 * sign of life for `patience` milliseconds. Tesseract.js can stay silent forever
 * when a download or the worker itself fails.
 */
function waitFor<T>(
  signal: AbortSignal,
  patience: number,
  start: (showLife: () => void) => Promise<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const showLife = () => {
      clearTimeout(timer)
      if (signal.aborted) return
      timer = setTimeout(() => reject(new Error(`No answer for ${patience} ms.`)), patience)
    }
    const stop = () => {
      clearTimeout(timer)
      reject(new Error('The reader was closed.'))
    }
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
    showLife()
    start(showLife)
      .then(resolve, reject)
      .finally(() => {
        clearTimeout(timer)
        signal.removeEventListener('abort', stop)
      })
  })
}

async function loadWorker(
  files: ReadingFiles,
  signal: AbortSignal,
  showLife: () => void,
): Promise<Worker> {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  signal.throwIfAborted()
  showLife()
  const worker = await new Promise<Worker>((resolve, reject) => {
    createWorker('eng', OEM.LSTM_ONLY, {
      ...files,
      workerBlobURL: false,
      // The browser already keeps downloaded files; nothing more is stored on the phone.
      cacheMethod: 'none',
      logger: showLife,
      // The only notice of trained data that cannot be loaded: the promise stays open then.
      errorHandler: reject,
    }).then(resolve, (error) => {
      // A browser gives no reason when the worker script itself cannot be loaded.
      reject(error ?? new Error('The worker script could not be loaded.'))
    })
  })
  await worker.setParameters({
    tessedit_char_whitelist: '0123456789',
    tessedit_pageseg_mode: PSM.SINGLE_WORD,
  })
  if (signal.aborted) {
    await worker.terminate()
    signal.throwIfAborted()
  }
  return worker
}

/** Starts loading the reading software. A problem with it is reported by `read`. */
export function openReader(files: ReadingFiles = siteFiles()): CardReader {
  const closing = new AbortController()
  const { signal } = closing
  const loading = waitFor(signal, LOAD_PATIENCE_MS, (showLife) =>
    loadWorker(files, signal, showLife),
  )
  let isClosed = false
  const release = () => {
    closing.abort()
    loading.then(
      (worker) => worker.terminate(),
      () => undefined,
    )
  }
  // Also stops a download that is given up on. `read` reports the problem itself.
  loading.catch(release)

  function fail(reason: 'load-failed' | 'read-failed', error: unknown): ReadOutcome {
    if (!isClosed) console.error(`Bingo Cards could not read the card (${reason}).`, error)
    release()
    return { ok: false, reason }
  }

  function close() {
    isClosed = true
    release()
  }

  async function read(squares: readonly Picture[]): Promise<ReadOutcome> {
    let worker: Worker
    try {
      worker = await loading
    } catch (error) {
      return fail('load-failed', error)
    }
    try {
      const readings: Reading[] = []
      for (const [square, picture] of squares.entries()) {
        const cleaned = square === CENTRE ? null : cleanSquare(picture)
        if (cleaned === null) {
          readings.push(BLANK)
          continue
        }
        const { data } = await waitFor(signal, READ_PATIENCE_MS, () =>
          worker.recognize(encodePicture(cleaned)),
        )
        readings.push({ text: data.text.trim(), confidence: data.confidence })
      }
      return { ok: true, readings }
    } catch (error) {
      return fail('read-failed', error)
    }
  }

  return { read, close }
}
