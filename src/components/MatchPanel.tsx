import { type FormEvent, useRef, useState } from 'react'
import { MAX_NUMBER, parseWholeNumber } from '../domain/card'
import type { MatchStatus, RefusalReason, Winner } from '../domain/match'
import type { WinRule } from '../domain/types'
import { describeRefusal, describeRule } from '../i18n/describe'
import { useLanguage } from '../i18n/LanguageProvider'

export interface MatchPanelProps {
  rule: WinRule
  drawn: readonly number[]
  status: MatchStatus
  winners: readonly Winner[]
  /** Returns why the number was refused, or `null` when it was accepted. */
  onEnter: (number: number) => RefusalReason | null
  onRemove: (number: number) => void
  onChangeRule: () => void
  onNewMatch: () => void
}

export function MatchPanel(props: MatchPanelProps) {
  const { rule, drawn, status, winners, onEnter, onRemove, onChangeRule, onNewMatch } = props
  const { t } = useLanguage()
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<RefusalReason | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isFinished = status === 'finished'

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const refusal = onEnter(parseWholeNumber(text) ?? Number.NaN)
    setProblem(refusal)
    if (refusal === null) setText('')
    // Keeps the phone's keyboard open for the next number.
    inputRef.current?.focus()
  }

  return (
    <section className="panel" aria-labelledby="match-panel-title" data-testid="match-panel">
      <div className="panel-header">
        <h2 id="match-panel-title">{t.matchPanel.title}</h2>
        <button
          type="button"
          onClick={() => {
            setProblem(null)
            onNewMatch()
          }}
          disabled={status === 'ready'}
          className={isFinished ? 'primary' : undefined}
          data-testid="match-panel-new-match-button"
        >
          {t.matchPanel.newMatch}
        </button>
      </div>

      <div className="panel-header">
        <p>
          {t.matchPanel.toWin}{' '}
          <strong data-testid="match-panel-rule">{describeRule(t, rule)}</strong>
        </p>
        <button
          id="match-panel-change-rule"
          type="button"
          onClick={onChangeRule}
          disabled={status === 'playing'}
          aria-label={t.matchPanel.changeRule}
          data-testid="match-panel-change-rule-button"
        >
          {t.matchPanel.change}
        </button>
      </div>

      <div aria-live="assertive" aria-atomic="true" data-testid="match-panel-announcement">
        {isFinished && (
          <div className="bingo">
            <strong>{t.matchPanel.bingo}</strong>{' '}
            <span>{t.matchPanel.winners(winners.map((winner) => winner.cardId))}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="match-panel-number">{t.matchPanel.drawnNumber(MAX_NUMBER)}</label>
        <div className="number-entry">
          <input
            ref={inputRef}
            id="match-panel-number"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setProblem(null)
            }}
            disabled={isFinished}
            aria-invalid={problem !== null}
            aria-describedby="match-panel-problem"
            data-testid="match-panel-number-input"
          />
          <button
            type="submit"
            className="primary"
            disabled={isFinished}
            data-testid="match-panel-enter-button"
          >
            {t.matchPanel.enter}
          </button>
        </div>
        <div role="alert" id="match-panel-problem" data-testid="match-panel-problem">
          {problem && <p className="message error">{describeRefusal(t, problem)}</p>}
        </div>
      </form>
      {isFinished && <p className="hint">{t.matchPanel.matchOver}</p>}

      <h3>{t.matchPanel.numbersEntered(drawn.length)}</h3>
      <ul
        className="drawn"
        aria-label={t.matchPanel.numbersLatestFirst}
        data-testid="drawn-numbers"
      >
        {[...drawn].reverse().map((number) => (
          <li key={number} data-testid={`drawn-number-${number}`}>
            <span>{number}</span>
            <button
              type="button"
              aria-label={t.matchPanel.remove(number)}
              onClick={() => {
                setProblem(null)
                onRemove(number)
              }}
              data-testid={`drawn-number-${number}-remove-button`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
