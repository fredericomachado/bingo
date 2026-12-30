import { useEffect, useRef, useState } from 'react'
import { type Analytics, siteAnalytics } from './analytics/analytics'
import { CONSENT_KEY, type ConsentChoice, loadConsent, saveConsent } from './analytics/consent'
import { CardEditor, type CardRefusal } from './components/CardEditor'
import { CardList } from './components/CardList'
import { ConfirmDialog, type ConfirmDialogProps } from './components/ConfirmDialog'
import { ConsentBanner } from './components/ConsentBanner'
import { MatchPanel } from './components/MatchPanel'
import { PrivacyPage } from './components/PrivacyPage'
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

type View =
  | { name: 'match' }
  | { name: 'editor'; card: Card | null }
  | { name: 'rules' }
  | { name: 'privacy'; openedFrom: string }

type Question = Omit<ConfirmDialogProps, 'onCancel'>

export interface AppProps {
  analytics?: Analytics
}

const DISCARD_WARNING = 'This clears the BINGO and the entered numbers, and starts a new match.'

export function App({ analytics = siteAnalytics }: AppProps) {
  const [loaded] = useState(loadState)
  const [state, setState] = useState(loaded.state)
  const [saveProblem, setSaveProblem] = useState<string | null>(null)
  const [view, setView] = useState<View>({ name: 'match' })
  const [question, setQuestion] = useState<Question | null>(null)
  const [consent, setConsent] = useState(() =>
    analytics.isAvailable ? (loadConsent()?.choice ?? null) : null,
  )
  const returnFocusId = useRef<string | null>(null)

  const status = matchStatus(state)
  const winners = findWinners(state)
  const isLocked = status === 'playing'

  /** What was already counted for this match, or happened before the app was opened. */
  const counted = useRef({ match_started: status !== 'ready', bingo: status === 'finished' })

  useEffect(() => {
    if (consent === 'accepted') analytics.start()
    if (consent === 'refused') analytics.stop()
  }, [analytics, consent])

  // A choice made in another open tab holds here too, so a refusal stops them all.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      const saved = event.key === CONSENT_KEY && loadConsent()
      if (saved) setConsent(saved.choice)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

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

  /**
   * Keeps a change that can clear the entered numbers. If it does, the next match
   * is counted again. Removing a number is a correction, so it does not come here.
   */
  function commitSetup(next: AppState) {
    if (state.drawn.length > 0 && next.drawn.length === 0) {
      counted.current = { match_started: false, bingo: false }
    }
    commit(next)
  }

  function countOnce(action: 'match_started' | 'bingo') {
    if (counted.current[action]) return
    counted.current[action] = true
    analytics.count(action)
  }

  function choose(choice: ConsentChoice) {
    saveConsent(choice)
    setConsent(choice)
  }

  function chooseInBanner(choice: ConsentChoice) {
    choose(choice)
    // The banner goes away together with the button that had the focus.
    document.getElementById('app-title')?.focus()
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
  function changeSetup(next: AppState, title: string, focusId: string, onKept?: () => void) {
    const finish = () => {
      commitSetup(next)
      showMatch(focusId)
      onKept?.()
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
    isScanned: boolean,
  ): CardRefusal | null {
    const result = card ? editCard(state, card.id, numbers, newId) : addCard(state, numbers, newId)
    if (!result.ok) return result
    if (card) {
      changeSetup(result.state, `Change card ${card.id}?`, `card-${newId}`)
    } else {
      changeSetup(result.state, `Add card ${newId}?`, 'card-list-add', () =>
        analytics.count(isScanned ? 'card_scanned' : 'card_typed'),
      )
    }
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
      () => commitSetup(result.state),
    )
  }

  function handleEnter(number: number): string | null {
    const result = enterNumber(state, number)
    if (!result.ok) return result.reason
    commit(result.state)
    countOnce('match_started')
    if (matchStatus(result.state) === 'finished') countOnce('bingo')
    return null
  }

  function handleRemove(number: number) {
    const result = removeNumber(state, number)
    if (result.ok) commit(result.state)
  }

  function handleNewMatch() {
    const start = () => commitSetup(startNewMatch(state))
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
          <h1 id="app-title" tabIndex={-1}>
            Bingo Cards
          </h1>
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
              {analytics.isAvailable && consent === null && (
                <ConsentBanner
                  onChoose={chooseInBanner}
                  onShowPrivacy={() =>
                    setView({ name: 'privacy', openedFrom: 'consent-banner-privacy' })
                  }
                />
              )}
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
              onSave={(...entries) => handleSaveCard(view.card, ...entries)}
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
          {view.name === 'privacy' && (
            <PrivacyPage
              choice={consent}
              onChoose={choose}
              // Once a choice is made, the banner and its button are gone.
              onBack={() => showMatch(consent === null ? view.openedFrom : 'app-privacy')}
            />
          )}
        </main>
        {analytics.isAvailable && view.name === 'match' && (
          <footer>
            <button
              id="app-privacy"
              type="button"
              className="link"
              onClick={() => setView({ name: 'privacy', openedFrom: 'app-privacy' })}
              data-testid="app-privacy-button"
            >
              Privacy
            </button>
          </footer>
        )}
      </div>
      {question && <ConfirmDialog {...question} onCancel={() => setQuestion(null)} />}
    </>
  )
}
