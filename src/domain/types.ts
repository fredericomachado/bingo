/**
 * A card's 25 squares are numbered 0 to 24, row by row from the top left.
 * `null` is the free centre, square 12.
 */
export interface Card {
  id: number
  numbers: (number | null)[]
}

export type LineKind = 'horizontal' | 'vertical' | 'diagonal'

export type ShapeName = 'l' | 'x' | 't' | 'plus' | 'corners' | 'frame'

export type WinRule =
  | { kind: LineKind }
  | { kind: 'full' }
  | { kind: 'shape'; shape: ShapeName }
  | { kind: 'custom'; squares: number[] }
  | { kind: 'hits'; count: number }

export interface AppState {
  cards: Card[]
  /** The ID the next new card gets. It only grows, so a deleted ID is never reused. */
  nextCardId: number
  rule: WinRule
  /** The current match's numbers, in the order they were entered. */
  drawn: number[]
}
