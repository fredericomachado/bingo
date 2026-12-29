export const CARD_SIZE = 5
export const SQUARE_COUNT = CARD_SIZE * CARD_SIZE
export const CENTRE = 12
export const MAX_NUMBER = 75

export interface ColumnRange {
  letter: string
  min: number
  max: number
}

export const COLUMN_RANGES: readonly ColumnRange[] = [
  { letter: 'B', min: 1, max: 15 },
  { letter: 'I', min: 16, max: 30 },
  { letter: 'N', min: 31, max: 45 },
  { letter: 'G', min: 46, max: 60 },
  { letter: 'O', min: 61, max: 75 },
]

export type SquareProblem = 'missing' | 'not-whole' | 'out-of-range' | 'repeated'

export interface SquareError {
  square: number
  problem: SquareProblem
}

export type CardCheck =
  | { ok: true; numbers: (number | null)[] }
  | { ok: false; errors: SquareError[] }

export function columnOf(square: number): ColumnRange {
  return COLUMN_RANGES[square % CARD_SIZE]
}

/** Names a square the way people read a card, such as "B row 1". */
export function squareName(square: number): string {
  return `${columnOf(square).letter} row ${Math.floor(square / CARD_SIZE) + 1}`
}

/** Reads typed text. Empty text gives `null`; text that is not a whole number gives `NaN`. */
export function parseWholeNumber(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN
}

function findProblem(value: number | null, square: number): SquareProblem | null {
  if (value === null) return 'missing'
  if (!Number.isInteger(value)) return 'not-whole'
  const { min, max } = columnOf(square)
  return value < min || value > max ? 'out-of-range' : null
}

/**
 * Checks a card's 25 squares and returns every wrong one. The centre is always
 * free, so whatever is in it is ignored. A repeated number is reported on each
 * square that holds it.
 */
export function checkCard(values: readonly (number | null)[]): CardCheck {
  if (values.length !== SQUARE_COUNT) {
    throw new RangeError(`A card has ${SQUARE_COUNT} squares, but ${values.length} were given.`)
  }

  const problems = values.map((value, square) =>
    square === CENTRE ? null : findProblem(value, square),
  )
  const isRepeated = (value: number | null, square: number) =>
    values.some(
      (other, otherSquare) =>
        otherSquare !== square &&
        otherSquare !== CENTRE &&
        problems[otherSquare] === null &&
        other === value,
    )

  const errors: SquareError[] = []
  values.forEach((value, square) => {
    if (square === CENTRE) return
    const problem = problems[square] ?? (isRepeated(value, square) ? 'repeated' : null)
    if (problem) errors.push({ square, problem })
  })

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, numbers: values.map((value, square) => (square === CENTRE ? null : value)) }
}
