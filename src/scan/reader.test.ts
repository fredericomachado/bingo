// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CENTRE } from '../domain/card'
import cards from './fixtures/cards.json'
import { type Picture, splitSquares } from './picture'
import { LOAD_PATIENCE_MS, openReader, type ReadingFiles } from './reader'
import { buildScanResult } from './result'

/** The trained data that is published with the app. The engine comes from the package. */
const INSTALLED: ReadingFiles = {
  langPath: installed('@tesseract.js-data/eng/4.0.0_best_int'),
}
const PICTURES = import.meta.glob<string>('./fixtures/*.pgm.gz', {
  query: '?url&inline',
  import: 'default',
  eager: true,
})

function installed(path: string): string {
  return decodeURIComponent(new URL(`../../node_modules/${path}`, import.meta.url).pathname)
}

/** Unpacks a card picture: a compressed PGM image with a three-line header. */
async function loadPicture(name: string): Promise<Picture> {
  const packed = await (await fetch(PICTURES[`./fixtures/${name}.pgm.gz`])).blob()
  const unpacked = packed.stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(unpacked).arrayBuffer())
  const header = /^P5\n(\d+) (\d+)\n255\n/.exec(new TextDecoder('latin1').decode(bytes.slice(0, 30)))
  if (!header) throw new Error(`${name} is not a PGM picture.`)
  return { width: Number(header[1]), height: Number(header[2]), data: bytes.slice(header[0].length) }
}

async function squaresOf({ name, frame }: (typeof cards)[number]) {
  return splitSquares(await loadPicture(name), frame)
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.doUnmock('tesseract.js')
})

describe('accuracy with the real engine', () => {
  it.each(cards)('NFR7 reads at least 22 of the 24 numbers of the $name card', async (card) => {
    const squares = await squaresOf(card)
    const reader = openReader(INSTALLED)
    const start = performance.now()
    const outcome = await reader.read(squares)
    const seconds = ((performance.now() - start) / 1000).toFixed(1)
    reader.close()

    if (!outcome.ok) throw new Error(outcome.reason)
    const result = buildScanResult(outcome.readings)
    if (!result.ok) throw new Error('No number was read.')
    const misread = card.numbers.flatMap((number, square) => {
      const entry = result.entries[square]
      if (square === CENTRE || entry === String(number)) return []
      return `${number} as "${entry}" ${result.unsure.has(square) ? 'marked' : 'NOT MARKED'}`
    })
    console.info(
      `${card.name}: ${24 - misread.length} of 24 in ${seconds} s with loading,`,
      `${result.unsure.size} marked unsure, misread: ${misread.join(', ') || 'none'}`,
    )
    expect(24 - misread.length).toBeGreaterThanOrEqual(22)
  })
})

describe('when the reading software cannot be loaded', () => {
  it('FR8.2 reports trained data that is missing, and works on the next try', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const squares = await squaresOf(cards[0])
    const broken = openReader({ langPath: installed('no-such-folder') })
    expect(await broken.read(squares)).toEqual({ ok: false, reason: 'load-failed' })
    expect(log).toHaveBeenCalledOnce()

    const reader = openReader(INSTALLED)
    expect(await reader.read(squares)).toMatchObject({ ok: true })
    reader.close()
  })

  it('FR8.2 NFR6 gives up on a download from the app site that never ends', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('document', { baseURI: 'https://example.test/bingo/index.html' })
    const createWorker = vi.fn(() => new Promise(() => {}))
    vi.doMock('tesseract.js', () => ({ createWorker, OEM: {}, PSM: {} }))
    vi.useFakeTimers()

    const outcome = openReader().read([])
    await vi.waitFor(() => expect(createWorker).toHaveBeenCalled())
    await vi.advanceTimersByTimeAsync(LOAD_PATIENCE_MS)
    expect(await outcome).toEqual({ ok: false, reason: 'load-failed' })
    expect(createWorker.mock.calls[0]).toEqual([
      'eng',
      undefined,
      expect.objectContaining({
        workerPath: 'https://example.test/bingo/ocr/worker.min.js',
        corePath: 'https://example.test/bingo/ocr',
        langPath: 'https://example.test/bingo/ocr',
      }),
    ])
  })

  it('NFR5 stops reading when the reader is closed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const reader = openReader(INSTALLED)
    const outcome = reader.read(await squaresOf(cards[0]))
    reader.close()
    expect(await outcome).toMatchObject({ ok: false })
    expect(log).not.toHaveBeenCalled()
  })
})
