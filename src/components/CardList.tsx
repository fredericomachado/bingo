import type { Winner } from '../domain/match'
import type { Card } from '../domain/types'
import { useLanguage } from '../i18n/LanguageProvider'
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
  const { t } = useLanguage()
  const drawnSet = new Set(drawn)
  const winningById = new Map(winners.map((winner) => [winner.cardId, winner.squares]))
  const winnersFirst = [
    ...cards.filter((card) => winningById.has(card.id)),
    ...cards.filter((card) => !winningById.has(card.id)),
  ]

  return (
    <section className="panel" aria-labelledby="card-list-title" data-testid="card-list">
      <div className="panel-header">
        <h2 id="card-list-title">{t.cardList.title(cards.length)}</h2>
        <button
          id="card-list-add"
          type="button"
          onClick={onAdd}
          disabled={isLocked}
          data-testid="card-list-add-button"
        >
          {t.cardList.add}
        </button>
      </div>
      {isLocked && (
        <p className="hint" data-testid="card-list-locked">
          {t.cardList.locked}
        </p>
      )}
      {cards.length === 0 && <p className="hint">{t.cardList.empty}</p>}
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
                {t.cardList.card(card.id)}
                {winning && <span className="badge"> {t.bingo}</span>}
              </h3>
              <CardGrid card={card} drawn={drawnSet} winning={winning ?? []} />
              <div className="button-row">
                <button
                  type="button"
                  aria-label={t.cardList.editCard(card.id)}
                  onClick={() => onEdit(card)}
                  disabled={isLocked}
                  data-testid={`card-${card.id}-edit-button`}
                >
                  {t.cardList.edit}
                </button>
                <button
                  type="button"
                  aria-label={t.cardList.deleteCard(card.id)}
                  onClick={() => onDelete(card)}
                  disabled={isLocked}
                  data-testid={`card-${card.id}-delete-button`}
                >
                  {t.cardList.delete}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
