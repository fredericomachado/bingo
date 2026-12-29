import { describe, expect, it } from 'vitest'
import {
  type Area,
  cleanSquare,
  encodePicture,
  frameInPicture,
  type Picture,
  splitSquares,
  toGrey,
} from './picture'

const PAPER = 230
const INK = 30

type Bar = Area & { value?: number }

/** Draws bars on an even background. */
function draw(size: number, background: number, bars: Bar[]): Picture {
  const data = new Uint8Array(size * size).fill(background)
  for (const { left, top, width, height, value = INK } of bars) {
    for (let y = top; y < top + height; y++) {
      data.fill(value, y * size + left, y * size + left + width)
    }
  }
  return { width: size, height: size, data }
}

/** Two bars that stand for the digits of a number, in a 100 pixel square with a 20 pixel margin. */
const NUMBER: Bar[] = [
  { left: 45, top: 45, width: 12, height: 50 },
  { left: 75, top: 45, width: 12, height: 50 },
]
const GRID: Bar[] = [
  { left: 19, top: 0, width: 3, height: 140 },
  { left: 119, top: 0, width: 3, height: 140 },
  { left: 0, top: 19, width: 140, height: 3 },
  { left: 0, top: 119, width: 140, height: 3 },
]

describe('finding the squares', () => {
  it('FR6.3 maps the on-screen frame to a portrait camera picture that is cut to fit', () => {
    const area = frameInPicture(
      { width: 400, height: 400 },
      { left: 40, top: 40, width: 320, height: 320 },
      { width: 1080, height: 1920 },
    )
    expect(area.left).toBeCloseTo(108)
    expect(area.top).toBeCloseTo(528)
    expect(area.width).toBeCloseTo(864)
    expect(area.height).toBeCloseTo(864)
  })

  it('FR6.3 splits the framed part into 25 squares, row by row', () => {
    const shares = Array.from({ length: 25 }, (_, square) => ({
      left: 30 + (square % 5) * 60,
      top: 40 + Math.floor(square / 5) * 60,
      width: 60,
      height: 60,
      value: square * 10,
    }))
    const frame = { left: 30, top: 40, width: 300, height: 300 }
    const squares = splitSquares(draw(400, 255, shares), frame)
    const middles = squares.map(({ width, height, data }) => data[(height / 2) * width + width / 2])
    expect(middles).toEqual(shares.map((share) => share.value))
  })

  it('FR6.3 copes with a frame that reaches past the edge of the picture', () => {
    const squares = splitSquares(draw(100, PAPER, []), { left: -20, top: -20, width: 140, height: 140 })
    expect(squares).toHaveLength(25)
    expect(squares.every((square) => square.data.every((value) => value === PAPER))).toBe(true)
  })

  it('FR6.3 turns camera colours into brightness', () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 0, 255, 0, 255])
    const { data } = toGrey(rgba, { width: 3, height: 1 })
    expect([...data]).toEqual([255, 0, 149])
  })
})

describe('cleaning a square', () => {
  it('FR6.3 gives the same black on white number for dark and for light ink', () => {
    const dark = cleanSquare(draw(140, PAPER, NUMBER))
    const light = cleanSquare(draw(140, INK, NUMBER.map((bar) => ({ ...bar, value: PAPER }))))
    expect(dark?.data[0]).toBe(255)
    expect(Math.min(...(dark?.data ?? []))).toBe(0)
    expect(light).toEqual(dark)
  })

  it("FR6.3 drops grid lines, neighbours' numbers and the line under a 6 or a 9", () => {
    const extras = [
      ...GRID,
      { left: 0, top: 50, width: 12, height: 40 },
      { left: 128, top: 50, width: 6, height: 40 },
      { left: 45, top: 104, width: 40, height: 3 },
    ]
    expect(cleanSquare(draw(140, PAPER, [...extras, ...NUMBER]))).toEqual(
      cleanSquare(draw(140, PAPER, NUMBER)),
    )
  })

  it('FR7.1 reports a square without a number as blank', () => {
    const speck = { left: 70, top: 70, width: 5, height: 5 }
    expect(cleanSquare(draw(140, PAPER, []))).toBeNull()
    expect(cleanSquare(draw(140, PAPER, GRID))).toBeNull()
    expect(cleanSquare(draw(140, PAPER, [speck]))).toBeNull()
  })
})

it('FR6.3 encodes a picture as a PGM image', () => {
  const bytes = encodePicture({ width: 2, height: 1, data: new Uint8Array([0, 255]) })
  expect([...bytes]).toEqual([...new TextEncoder().encode('P5\n2 1\n255\n'), 0, 255])
})
