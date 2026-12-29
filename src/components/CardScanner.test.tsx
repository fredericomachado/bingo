import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Camera, type CameraOutcome, openCamera } from '../scan/camera'
import type { Picture } from '../scan/picture'
import { type CardReader, openReader, type ReadOutcome } from '../scan/reader'
import { cardNumbers } from '../test-helpers'
import { CardScanner } from './CardScanner'

vi.mock('../scan/camera')
vi.mock('../scan/reader')

/** A 600 by 400 picture whose 25 squares, 60 pixels wide around its middle, each have their own grey. */
const PICTURE: Picture = {
  width: 600,
  height: 400,
  data: Uint8Array.from({ length: 600 * 400 }, (_, i) => {
    const column = Math.floor(((i % 600) - 150) / 60)
    const row = Math.floor((Math.floor(i / 600) - 50) / 60)
    const isInside = column >= 0 && column < 5 && row >= 0 && row < 5
    return isInside ? (row * 5 + column) * 10 : 255
  }),
}

const READ: ReadOutcome = {
  ok: true,
  readings: cardNumbers({ 7: null }).map((number, square) => ({
    text: number?.toString() ?? '',
    confidence: square === 3 ? 20 : 95,
  })),
}

let camera: { [Key in keyof Camera]: ReturnType<typeof vi.fn<Camera[Key]>> }
let reader: { [Key in keyof CardReader]: ReturnType<typeof vi.fn<CardReader[Key]>> }

beforeEach(() => {
  camera = { show: vi.fn(), takePicture: vi.fn(() => PICTURE), stop: vi.fn() }
  reader = { read: vi.fn(async () => READ), close: vi.fn() }
  vi.mocked(openCamera).mockResolvedValue({ ok: true, camera })
  vi.mocked(openReader).mockImplementation(() => reader)
  // The view shows the middle 400 by 400 pixels of the picture at half size.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.className === 'scan-frame'
      ? new DOMRect(35, 45, 150, 150)
      : new DOMRect(10, 20, 200, 200)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
})

function openScanner() {
  const user = userEvent.setup()
  const onRead = vi.fn()
  const onCancel = vi.fn()
  const { unmount } = render(<CardScanner onRead={onRead} onCancel={onCancel} />)
  const tap = (testId: string) => user.click(screen.getByTestId(testId))
  return {
    onRead,
    onCancel,
    unmount,
    tap,
    take: async () => {
      await vi.waitFor(() => expect(camera.show).toHaveBeenCalled())
      fireEvent.loadedData(screen.getByTestId('card-scanner-video'))
      await tap('card-scanner-take-button')
    },
  }
}

const problem = () => screen.getByTestId('card-scanner-problem')

describe('taking the picture', () => {
  it('FR6.2 FR6.3 reads the squares inside the frame and hands over the numbers', async () => {
    let finish = (_: ReadOutcome) => {}
    reader.read.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { take, onRead } = openScanner()
    expect(screen.getByRole('heading', { name: 'Scan card' })).toHaveFocus()
    expect(screen.getByTestId('card-scanner-take-button')).toBeDisabled()
    await take()

    expect(camera.stop).toHaveBeenCalled()
    expect(screen.getByTestId('card-scanner-progress')).toHaveTextContent('Reading the numbers')
    const [squares] = reader.read.mock.calls[0]
    const middles = squares.map(({ width, height, data }) => data[(height / 2) * width + width / 2])
    expect(middles).toEqual(Array.from({ length: 25 }, (_, square) => square * 10))

    finish(READ)
    await vi.waitFor(() => expect(onRead).toHaveBeenCalledOnce())
    const [entries, unsure] = onRead.mock.calls[0]
    expect(entries).toEqual(cardNumbers({ 7: null }).map((number) => number?.toString() ?? ''))
    expect([...unsure].sort()).toEqual([3, 7])
  })

  it('FR6.5 says when no number was read, and hands over nothing', async () => {
    const nothing = Array.from({ length: 25 }, () => ({ text: '', confidence: 0 }))
    reader.read.mockResolvedValue({ ok: true, readings: nothing })
    const { take, tap, onRead, onCancel } = openScanner()
    await take()
    await vi.waitFor(() => expect(problem()).toHaveTextContent('No number could be read'))
    expect(screen.getByTestId('card-scanner-retry-button')).toBeEnabled()
    await tap('card-scanner-cancel-button')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onRead).not.toHaveBeenCalled()
  })
})

describe('leaving the scanner', () => {
  it('FR6.2 NFR5 turns the camera off, and ignores numbers that arrive later', async () => {
    let finish = (_: ReadOutcome) => {}
    reader.read.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { take, onRead, unmount } = openScanner()
    await take()
    unmount()
    expect(reader.close).toHaveBeenCalledOnce()
    finish(READ)
    await Promise.resolve()
    expect(onRead).not.toHaveBeenCalled()
  })

  it('NFR5 turns the camera off when it is not used', async () => {
    const { unmount } = openScanner()
    await vi.waitFor(() => expect(camera.show).toHaveBeenCalled())
    expect(camera.stop).not.toHaveBeenCalled()
    unmount()
    expect(camera.stop).toHaveBeenCalledOnce()
  })

  it('NFR5 turns the camera off when permission arrives after leaving', async () => {
    let allow = (_: CameraOutcome) => {}
    vi.mocked(openCamera).mockReturnValue(new Promise((resolve) => (allow = resolve)))
    const { unmount } = openScanner()
    unmount()
    allow({ ok: true, camera })
    await vi.waitFor(() => expect(camera.stop).toHaveBeenCalledOnce())
    expect(openReader).not.toHaveBeenCalled()
  })
})

describe('when scanning is not possible', () => {
  it.each([
    ['refused', 'The camera is not allowed'],
    ['no-camera', 'No camera was found'],
    ['not-offered', 'This browser does not offer a camera'],
  ] as const)('FR8.1 says that the camera is %s and offers typing', async (cause, message) => {
    vi.mocked(openCamera).mockResolvedValue({ ok: false, problem: cause })
    const { tap, onCancel } = openScanner()
    await vi.waitFor(() => expect(problem()).toHaveTextContent(message))
    expect(openReader).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Type the numbers' })).toBeEnabled()
    await tap('card-scanner-cancel-button')
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('FR8.2 says when the reading software did not load, and tries again afresh', async () => {
    reader.read.mockResolvedValueOnce({ ok: false, reason: 'load-failed' })
    const { take, tap, onRead } = openScanner()
    await take()
    await vi.waitFor(() => expect(problem()).toHaveTextContent('could not be downloaded'))

    await tap('card-scanner-retry-button')
    expect(problem()).toBeEmptyDOMElement()
    expect(reader.close).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(openReader).toHaveBeenCalledTimes(2))
    await take()
    await vi.waitFor(() => expect(onRead).toHaveBeenCalledOnce())
  })
})
