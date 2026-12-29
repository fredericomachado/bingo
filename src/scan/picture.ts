import { CARD_SIZE, SQUARE_COUNT } from '../domain/card'

/** A greyscale picture: one byte per pixel, row by row, from 0 (black) to 255 (white). */
export interface Picture {
  width: number
  height: number
  data: Uint8Array
}

export interface Size {
  width: number
  height: number
}

export interface Area extends Size {
  left: number
  top: number
}

/** The size of one square's share of the frame, in the pixels it is cleaned at. */
const SHARE = 100
/** How much is cut on each side of a square's share, so a crooked number is still whole. */
const MARGIN = 20
const CUT = SHARE + 2 * MARGIN
/** Ink and paper closer in brightness than this are taken as an empty square. */
const MIN_CONTRAST = 40
/** The least height of a number. Smaller marks are dirt, or noise from the camera. */
const MIN_NUMBER_HEIGHT = 0.2 * SHARE
/** A shape larger than this is a grid line or a box around the number. */
const MAX_NUMBER_SIZE = 0.9 * SHARE
/** The digit height the reader is given, and the white border around it. */
const READER_HEIGHT = 40
const READER_PADDING = 10
/** The gap added between digits, as a share of their height. Set close, 11 is often read as 1. */
const DIGIT_GAP = 0.3
/** How far the soft edge of printed ink reaches. */
const EDGE = 2

const WHITE = 255

/** Turns camera pixels (red, green, blue, alpha) into a greyscale picture. */
export function toGrey(rgba: Uint8ClampedArray, { width, height }: Size): Picture {
  const data = new Uint8Array(width * height)
  for (let i = 0; i < data.length; i++) {
    data[i] = 0.299 * rgba[4 * i] + 0.587 * rgba[4 * i + 1] + 0.114 * rgba[4 * i + 2]
  }
  return { width, height, data }
}

/**
 * Finds the part of the camera picture that is behind the on-screen frame. The
 * view shows the picture enlarged to fill it and centred, with the rest cut off
 * (`object-fit: cover`). `frame` is measured from the view's top left corner.
 */
export function frameInPicture(view: Size, frame: Area, picture: Size): Area {
  const scale = Math.max(view.width / picture.width, view.height / picture.height)
  return {
    left: (frame.left - (view.width - picture.width * scale) / 2) / scale,
    top: (frame.top - (view.height - picture.height * scale) / 2) / scale,
    width: frame.width / scale,
    height: frame.height / scale,
  }
}

/** Reads the brightness between pixels. Outside the picture, its edge carries on. */
function sampleAt({ width, height, data }: Picture, x: number, y: number): number {
  const left = Math.min(Math.max(x - 0.5, 0), width - 1)
  const top = Math.min(Math.max(y - 0.5, 0), height - 1)
  const x0 = Math.floor(left)
  const y0 = Math.floor(top)
  const x1 = Math.min(x0 + 1, width - 1)
  const y1 = Math.min(y0 + 1, height - 1)
  const upper = data[y0 * width + x0] * (x0 + 1 - left) + data[y0 * width + x1] * (left - x0)
  const lower = data[y1 * width + x0] * (x0 + 1 - left) + data[y1 * width + x1] * (left - x0)
  return upper * (y0 + 1 - top) + lower * (top - y0)
}

/** Cuts an area out of a picture and scales it to the given size. */
export function cropPicture(picture: Picture, area: Area, { width, height }: Size): Picture {
  const stepX = area.width / width
  const stepY = area.height / height
  // Averages several samples when shrinking, which also evens out camera noise.
  const samplesX = Math.max(1, Math.ceil(stepX))
  const samplesY = Math.max(1, Math.ceil(stepY))
  const data = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let j = 0; j < samplesY; j++) {
        for (let i = 0; i < samplesX; i++) {
          sum += sampleAt(
            picture,
            area.left + (x + (i + 0.5) / samplesX) * stepX,
            area.top + (y + (j + 0.5) / samplesY) * stepY,
          )
        }
      }
      data[y * width + x] = Math.round(sum / (samplesX * samplesY))
    }
  }
  return { width, height, data }
}

/**
 * Cuts the 25 squares out of the framed part of a picture, row by row. Each one
 * is a little larger than its share, so it also shows some of its neighbours.
 */
export function splitSquares(picture: Picture, frame: Area): Picture[] {
  const scaleX = frame.width / CARD_SIZE / SHARE
  const scaleY = frame.height / CARD_SIZE / SHARE
  return Array.from({ length: SQUARE_COUNT }, (_, square) => {
    const column = square % CARD_SIZE
    const row = Math.floor(square / CARD_SIZE)
    const area = {
      left: frame.left + (column * SHARE - MARGIN) * scaleX,
      top: frame.top + (row * SHARE - MARGIN) * scaleY,
      width: CUT * scaleX,
      height: CUT * scaleY,
    }
    return cropPicture(picture, area, { width: CUT, height: CUT })
  })
}

interface Tones {
  ink: number
  paper: number
  threshold: number
}

/**
 * Finds the brightness of the ink and the paper in the middle of a square, with
 * Otsu's method. Most of a square is paper, which tells light numbers on a dark
 * square from dark ones on a light square. An even square gives `null`.
 */
function findTones({ width, data }: Picture): Tones | null {
  const start = Math.round(MARGIN + 0.15 * SHARE)
  const end = CUT - start
  const histogram = new Array<number>(256).fill(0)
  for (let y = start; y < end; y++) {
    for (let x = start; x < end; x++) histogram[data[y * width + x]]++
  }
  const count = (end - start) ** 2
  const total = histogram.reduce((sum, pixels, value) => sum + pixels * value, 0)

  let best = { spread: -1, threshold: 0, dark: 0, light: 0, darkCount: 0 }
  let darkCount = 0
  let darkTotal = 0
  for (let value = 0; value < 255; value++) {
    darkCount += histogram[value]
    darkTotal += histogram[value] * value
    if (darkCount === 0 || darkCount === count) continue
    const dark = darkTotal / darkCount
    const light = (total - darkTotal) / (count - darkCount)
    const spread = darkCount * (count - darkCount) * (light - dark) ** 2
    if (spread > best.spread) {
      best = { spread, threshold: (dark + light) / 2, dark, light, darkCount }
    }
  }

  const { threshold, dark, light } = best
  if (light - dark < MIN_CONTRAST) return null
  return best.darkCount > count / 2
    ? { ink: light, paper: dark, threshold }
    : { ink: dark, paper: light, threshold }
}

interface Shape {
  pixels: number[]
  left: number
  right: number
  top: number
  bottom: number
}

/** Groups the ink of a square into shapes whose pixels touch each other. */
function findShapes(isInk: boolean[]): Shape[] {
  const seen = new Uint8Array(isInk.length)
  const shapes: Shape[] = []
  for (let start = 0; start < isInk.length; start++) {
    if (!isInk[start] || seen[start]) continue
    seen[start] = 1
    const shape = { pixels: [start], left: CUT, right: 0, top: CUT, bottom: 0 }
    // The list grows while it is walked, until no touching pixel is left.
    for (const pixel of shape.pixels) {
      const x = pixel % CUT
      const y = Math.floor(pixel / CUT)
      shape.left = Math.min(shape.left, x)
      shape.right = Math.max(shape.right, x)
      shape.top = Math.min(shape.top, y)
      shape.bottom = Math.max(shape.bottom, y)
      for (let ny = Math.max(y - 1, 0); ny <= Math.min(y + 1, CUT - 1); ny++) {
        for (let nx = Math.max(x - 1, 0); nx <= Math.min(x + 1, CUT - 1); nx++) {
          const next = ny * CUT + nx
          if (!isInk[next] || seen[next]) continue
          seen[next] = 1
          shape.pixels.push(next)
        }
      }
    }
    shapes.push(shape)
  }
  return shapes
}

const heightOf = (shape: Shape) => shape.bottom - shape.top + 1

/** Tells a square's own ink from grid lines, boxes and its neighbours' numbers. */
function belongsToSquare(shape: Shape): boolean {
  const { left, right, top, bottom } = shape
  const reachesEdge = left === 0 || top === 0 || right === CUT - 1 || bottom === CUT - 1
  const isInShare = (from: number, to: number) => {
    const middle = (from + to) / 2
    return middle >= MARGIN && middle < CUT - MARGIN
  }
  return (
    !reachesEdge &&
    isInShare(left, right) &&
    isInShare(top, bottom) &&
    right - left < MAX_NUMBER_SIZE &&
    bottom - top < MAX_NUMBER_SIZE
  )
}

/** Picks the shapes that make up the number, left to right; none when the square is blank. */
function findNumber(isInk: boolean[]): Shape[] {
  const shapes = findShapes(isInk)
    .filter(belongsToSquare)
    .sort((a, b) => a.left - b.left)
  if (shapes.length === 0) return []
  const tallest = shapes.reduce((a, b) => (heightOf(b) > heightOf(a) ? b : a))
  if (heightOf(tallest) < MIN_NUMBER_HEIGHT) return []
  // Leaves out dirt, and the line some cards print under a 6 or a 9.
  return shapes.filter((shape) => {
    const middle = (shape.top + shape.bottom) / 2
    return (
      middle >= tallest.top &&
      middle <= tallest.bottom &&
      shape.pixels.length >= 0.05 * tallest.pixels.length
    )
  })
}

/**
 * Prepares a square from `splitSquares` for the reader: only its own number,
 * black on white, at an even size with a white border. A square with no number
 * in it gives `null`.
 */
export function cleanSquare(square: Picture): Picture | null {
  const tones = findTones(square)
  if (!tones) return null
  const { ink, paper, threshold } = tones
  const isInk = Array.from(square.data, (value) =>
    ink < paper ? value <= threshold : value > threshold,
  )
  const shapes = findNumber(isInk)
  if (shapes.length === 0) return null

  const left = shapes[0].left - EDGE
  const top = Math.min(...shapes.map((shape) => shape.top)) - EDGE
  const bottom = Math.max(...shapes.map((shape) => shape.bottom)) + EDGE
  const height = bottom - top + 1

  // Every digit after the first moves right, which leaves a gap before it.
  const gap = Math.round(DIGIT_GAP * height)
  const cleaned = new Uint8Array(CUT * 2 * CUT).fill(WHITE)
  let shift = 0
  let right = shapes[0].right
  for (const shape of shapes) {
    if (shape.left > right) shift += gap
    right = Math.max(right, shape.right)
    const own = new Set(shape.pixels)
    for (const pixel of shape.pixels) {
      // Keeps the soft edge around the ink, which the reader is used to.
      for (let dy = -EDGE; dy <= EDGE; dy++) {
        for (let dx = -EDGE; dx <= EDGE; dx++) {
          const x = (pixel % CUT) + dx
          const y = Math.floor(pixel / CUT) + dy
          if (x < 0 || x >= CUT || y < 0 || y >= CUT) continue
          const near = y * CUT + x
          if (isInk[near] && !own.has(near)) continue
          const whiteness = (square.data[near] - ink) / (paper - ink)
          cleaned[y * 2 * CUT + x + shift] = WHITE * Math.min(Math.max(whiteness, 0), 1)
        }
      }
    }
  }

  const width = right + shift + EDGE + 1 - left
  const scale = READER_HEIGHT / height
  const border = READER_PADDING / scale
  return cropPicture(
    { width: 2 * CUT, height: CUT, data: cleaned },
    { left: left - border, top: top - border, width: width + 2 * border, height: height + 2 * border },
    {
      width: Math.round(width * scale) + 2 * READER_PADDING,
      height: READER_HEIGHT + 2 * READER_PADDING,
    },
  )
}

/** Encodes a picture as the bytes of a PGM image file, which needs no canvas. */
export function encodePicture({ width, height, data }: Picture): Uint8Array {
  const header = new TextEncoder().encode(`P5\n${width} ${height}\n255\n`)
  const bytes = new Uint8Array(header.length + data.length)
  bytes.set(header)
  bytes.set(data, header.length)
  return bytes
}
