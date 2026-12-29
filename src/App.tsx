import { useEffect, useRef, useState } from 'react'
import { CardEditor, type CardRefusal } from './components/CardEditor'
import { CardList } from './components/CardList'
import { ConfirmDialog, type ConfirmDialogProps } from './components/ConfirmDialog'
import { MatchPanel } from './components/MatchPanel'
import { RulePicker } from './components/RulePicker'
import {
  addCard,
  deleteCard,
  editCard,
  enterNumber,
  findWinners,
  matchStatus,
  removeNumber,
  setRule,
  startNewMatch,
} from './domain/match'
import type { AppState, Card, WinRule } from './domain/types'
import { loadState, saveState } from './storage/storage'

type View = { name: 'match' } | { name: 'editor'; card: Card | null } | { name: 'rules' }

type Question = Omit<ConfirmDialogProps, 'onCancel'>

const DISCARD_WARNING = 'This clears the BINGO and the entered numbers, and starts a new match.'

export function App() {
  const [loaded] = useState(loadState)
  const [state, setState] = useState(loaded.state)
  const [saveProblem, setSaveProblem] = useState<string | null>(null)
  const [view, setView] = useState<View>({ name: 'match' })
  const [question, setQuestion] = useState<Question | null>(null)
  const returnFocusId = useRef<string | null>(null)

  const status = matchStatus(state)
  const winners = findWinners(state)
  const isLocked = status === 'playing'

  // Coming back from another screen, show the person the part they left from.
  useEffect(() => {
    if (view.name !== 'match' || returnFocusId.current === null) return
    document.getElementById(returnFocusId.current)?.focus()
    returnFocusId.current = null
  }, [view])

  function commit(next: AppState) {
    if (next === state) return
    setState(next)
    const saved = saveState(next)
    setSaveProblem(saved.ok ? null : saved.reason)
  }

  function ask(title: string, message: string, confirmLabel: string, action: () => void) {
    setQuestion({
      title,
      message,
      confirmLabel,
      onConfirm: () => {
        setQuestion(null)
        action()
      },
    })
  }

  function showMatch(focusId: string) {
    returnFocusId.current = focusId
    setView({ name: 'match' })
  }

  /** Keeps a card or rule change, asking first when it clears a finished match. */
  function changeSetup(next: AppState, title: string, focusId: string) {
    const finish = () => {
      commit(next)
      showMatch(focusId)
    }
    if (status === 'finished' && next.drawn.length === 0) {
      ask(title, DISCARD_WARNING, 'Save and start new match', finish)
    } else {
      finish()
    }
  }

  function handleSaveCard(
    card: Card | null,
    numbers: (number | null)[],
    newId: number | null,
  ): CardRefusal | null {
    const result = card ? editCard(state, card.id, numbers, newId) : addCard(state, numbers, newId)
    if (!result.ok) return result
    if (card) changeSetup(result.state, `Change card ${card.id}?`, `card-${newId}`)
    else changeSetup(result.state, `Add card ${newId}?`, 'card-list-add')
    return null
  }

  function handleSaveRule(rule: WinRule): string | null {
    const result = setRule(state, rule)
    if (!result.ok) return result.reason
    changeSetup(result.state, 'Change how to win?', 'match-panel-change-rule')
    return null
  }

  function handleDelete(card: Card) {
    const result = deleteCard(state, card.id)
    if (!result.ok) return
    const warning = status === 'finished' ? ` ${DISCARD_WARNING}` : ''
    ask(
      `Delete card ${card.id}?`,
      `The card cannot be brought back.${warning}`,
      'Delete card',
      () => commit(result.state),
    )
  }

  function handleEnter(number: number): string | null {
    const result = enterNumber(state, number)
    if (!result.ok) return result.reason
    commit(result.state)
    return null
  }

  function handleRemove(number: number) {
    const result = removeNumber(state, number)
    if (result.ok) commit(result.state)
  }

  function handleNewMatch() {
    const start = () => commit(startNewMatch(state))
    if (status !== 'playing') return start()
    ask(
      'Start a new match?',
      'This match is still in progress. Its entered numbers will be cleared.',
      'Start new match',
      start,
    )
  }

  return (
    <>
      <div className="app" inert={question !== null}>
        <header>
          <h1>Bingo Cards</h1>
        </header>
        {loaded.problem && (
          <p className="message error" role="alert" data-testid="app-load-problem">
            {loaded.problem}
          </p>
        )}
        <div role="alert" data-testid="app-save-problem">
          {saveProblem && <p className="message error">{saveProblem}</p>}
        </div>
        <main>
          {view.name === 'match' && (
            <>
              <MatchPanel
                rule={state.rule}
                drawn={state.drawn}
                status={status}
                winners={winners}
                onEnter={handleEnter}
                onRemove={handleRemove}
                onChangeRule={() => setView({ name: 'rules' })}
                onNewMatch={handleNewMatch}
              />
              <CardList
                cards={state.cards}
                drawn={state.drawn}
                winners={winners}
                isLocked={isLocked}
                onAdd={() => setView({ name: 'editor', card: null })}
                onEdit={(card) => setView({ name: 'editor', card })}
                onDelete={handleDelete}
              />
            </>
          )}
          {view.name === 'editor' && (
            <CardEditor
              card={view.card}
              cardId={view.card?.id ?? state.nextCardId}
              onSave={(numbers, newId) => handleSaveCard(view.card, numbers, newId)}
              onCancel={() => showMatch(view.card ? `card-${view.card.id}` : 'card-list-add')}
            />
          )}
          {view.name === 'rules' && (
            <RulePicker
              rule={state.rule}
              onSave={handleSaveRule}
              onCancel={() => showMatch('match-panel-change-rule')}
            />
          )}
        </main>
      </div>
      {question && <ConfirmDialog {...question} onCancel={() => setQuestion(null)} />}
    </>
  )
}
