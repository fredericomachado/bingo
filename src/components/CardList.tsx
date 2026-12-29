import type { Winner } from '../domain/match'
import type { Card } from '../domain/types'
import { CardGrid } from './CardGrid'

export interface CardListProps {
  cards: readonly Card[]
  drawn: readonly number[]
  winners: readonly Winner[]
  isLocked: boolean
  onAdd: () => void
  onEdit: (card: Card) => void
  onDelete: (card: Card) => void
}

export function CardList(props: CardListProps) {
  const { cards, drawn, winners, isLocked, onAdd, onEdit, onDelete } = props
  const drawnSet = new Set(drawn)
  const winningById = new Map(winners.map((winner) => [winner.cardId, winner.squares]))
  const winnersFirst = [
    ...cards.filter((card) => winningById.has(card.id)),
    ...cards.filter((card) => !winningById.has(card.id)),
  ]

  return (
    <section className="panel" aria-labelledby="card-list-title" data-testid="card-list">
      <div className="panel-header">
        <h2 id="card-list-title">Cards ({cards.length})</h2>
        <button
          id="card-list-add"
          type="button"
          onClick={onAdd}
          disabled={isLocked}
          data-testid="card-list-add-button"
        >
          Add card
        </button>
      </div>
      {isLocked && (
        <p className="hint" data-testid="card-list-locked">
          Cards are locked until this match ends.
        </p>
      )}
      {cards.length === 0 && <p className="hint">Add your first card to start playing.</p>}
      <ul className="cards">
        {winnersFirst.map((card) => {
          const winning = winningById.get(card.id)
          return (
            <li
              key={card.id}
              id={`card-${card.id}`}
              tabIndex={-1}
              className={winning ? 'card winner' : 'card'}
              data-testid={`card-${card.id}`}
            >
              <h3>
                Card {card.id}
                {winning && <span className="badge"> BINGO</span>}
              </h3>
              <CardGrid card={card} drawn={drawnSet} winning={winning ?? []} />
              <div className="button-row">
                <button
                  type="button"
                  aria-label={`Edit card ${card.id}`}
                  onClick={() => onEdit(card)}
                  disabled={isLocked}
                  data-testid={`card-${card.id}-edit-button`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  aria-label={`Delete card ${card.id}`}
                  onClick={() => onDelete(card)}
                  disabled={isLocked}
                  data-testid={`card-${card.id}-delete-button`}
                >
                  Delete
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
