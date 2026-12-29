import { CENTRE, SQUARE_COUNT, columnOf } from './domain/card'

/**
 * The 25 squares of a valid card, with overrides for the squares a test cares
 * about. Column B reads 1-5 from the top, I 16-20, N 31-35, G 46-50, O 61-65.
 * `offset` (0 to 10) shifts every number within its column range.
 */
export function cardNumbers(
  overrides: Record<number, number | null> = {},
  offset = 0,
): (number | null)[] {
  return Array.from({ length: SQUARE_COUNT }, (_, square) => {
    if (square in overrides) return overrides[square]
    return square === CENTRE ? null : columnOf(square).min + Math.floor(square / 5) + offset
  })
}
