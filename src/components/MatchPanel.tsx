import { type FormEvent, useRef, useState } from 'react'
import { MAX_NUMBER, parseWholeNumber } from '../domain/card'
import type { MatchStatus, Winner } from '../domain/match'
import { describeRule } from '../domain/rules'
import type { WinRule } from '../domain/types'

export interface MatchPanelProps {
  rule: WinRule
  drawn: readonly number[]
  status: MatchStatus
  winners: readonly Winner[]
  /** Returns why the number was refused, or `null` when it was accepted. */
  onEnter: (number: number) => string | null
  onRemove: (number: number) => void
  onChangeRule: () => void
  onNewMatch: () => void
}

function announceWinners(winners: readonly Winner[]): string {
  const ids = winners.map((winner) => String(winner.cardId))
  if (ids.length === 1) return `Card ${ids[0]} wins`
  return `Cards ${new Intl.ListFormat('en').format(ids)} win`
}

export function MatchPanel(props: MatchPanelProps) {
  const { rule, drawn, status, winners, onEnter, onRemove, onChangeRule, onNewMatch } = props
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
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
        <h2 id="match-panel-title">Match</h2>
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
          New match
        </button>
      </div>

      <div className="panel-header">
        <p>
          To win: <strong data-testid="match-panel-rule">{describeRule(rule)}</strong>
        </p>
        <button
          id="match-panel-change-rule"
          type="button"
          onClick={onChangeRule}
          disabled={status === 'playing'}
          aria-label="Change how to win"
          data-testid="match-panel-change-rule-button"
        >
          Change
        </button>
      </div>

      <div aria-live="assertive" aria-atomic="true" data-testid="match-panel-announcement">
        {isFinished && (
          <div className="bingo">
            <strong>BINGO!</strong> <span>{announceWinners(winners)}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="match-panel-number">Drawn number (1 to {MAX_NUMBER})</label>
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
            Enter
          </button>
        </div>
        <div role="alert" id="match-panel-problem" data-testid="match-panel-problem">
          {problem && <p className="message error">{problem}</p>}
        </div>
      </form>
      {isFinished && (
        <p className="hint">
          This match is over. Start a new match, or remove a number that was entered by mistake.
        </p>
      )}

      <h3>Numbers entered ({drawn.length})</h3>
      <ul className="drawn" aria-label="Numbers entered, latest first" data-testid="drawn-numbers">
        {[...drawn].reverse().map((number) => (
          <li key={number} data-testid={`drawn-number-${number}`}>
            <span>{number}</span>
            <button
              type="button"
              aria-label={`Remove ${number}`}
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
