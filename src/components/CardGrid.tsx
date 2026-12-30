import { COLUMN_RANGES } from '../domain/card'
import { markedSquares } from '../domain/rules'
import type { Card } from '../domain/types'
import { useLanguage } from '../i18n/LanguageProvider'

const INDEXES = [0, 1, 2, 3, 4]

export interface CardGridProps {
  card: Card
  drawn: ReadonlySet<number>
  /** The squares that made the card win; empty while it has not won. */
  winning: readonly number[]
}

export function CardGrid({ card, drawn, winning }: CardGridProps) {
  const { t } = useLanguage()
  const marked = new Set(markedSquares(card, drawn))
  const won = new Set(winning)

  function renderSquare(square: number) {
    const number = card.numbers[square]
    const classNames = [
      number === null && 'free',
      marked.has(square) && 'marked',
      won.has(square) && 'winning',
    ].filter(Boolean)
    return (
      <td
        key={square}
        className={classNames.join(' ')}
        data-testid={`card-${card.id}-square-${square}`}
      >
        {number ?? (
          <>
            <span aria-hidden="true">★</span>
            <span className="visually-hidden">{t.free}</span>
          </>
        )}
        {marked.has(square) && <span className="visually-hidden"> {t.cardGrid.marked}</span>}
        {won.has(square) && <span className="visually-hidden"> {t.cardGrid.winning}</span>}
      </td>
    )
  }

  return (
    <table className="card-grid" aria-label={t.cardGrid.title(card.id)}>
      <thead>
        <tr>
          {COLUMN_RANGES.map(({ letter }) => (
            <th key={letter} scope="col">
              {letter}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {INDEXES.map((row) => (
          <tr key={row}>{INDEXES.map((column) => renderSquare(row * 5 + column))}</tr>
        ))}
      </tbody>
    </table>
  )
}
