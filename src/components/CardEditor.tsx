import { type FormEvent, useEffect, useRef, useState } from 'react'
import {
  CENTRE,
  COLUMN_RANGES,
  columnOf,
  parseWholeNumber,
  type SquareError,
  squareName,
} from '../domain/card'
import type { Card } from '../domain/types'
import { CardScanner } from './CardScanner'

export interface CardRefusal {
  reason: string
  errors?: SquareError[]
  cardIdProblem?: string
}

export interface CardEditorProps {
  /** The card to change, or `null` for a new one. */
  card: Card | null
  /** The ID the card has, or the one suggested for a new card. */
  cardId: number
  /**
   * Receives the squares, the typed card number, and whether the squares were
   * filled in by a scan. Returns why the card was refused, or `null` when it was
   * accepted.
   */
  onSave: (
    numbers: (number | null)[],
    newId: number | null,
    isScanned: boolean,
  ) => CardRefusal | null
  onCancel: () => void
}

function describeProblem({ square, problem }: SquareError): string {
  const { letter, min, max } = columnOf(square)
  switch (problem) {
    case 'missing':
      return 'Number missing'
    case 'not-whole':
      return 'Not a whole number'
    case 'repeated':
      return 'Repeated number'
    case 'out-of-range':
      return `Column ${letter} takes ${min} to ${max}`
  }
}

/** Groups wrong squares by problem, so an empty card does not give 24 separate lines. */
function groupErrors(errors: readonly SquareError[]): [string, string][] {
  const groups = new Map<string, string[]>()
  for (const error of errors) {
    const text = describeProblem(error)
    groups.set(text, [...(groups.get(text) ?? []), squareName(error.square)])
  }
  return [...groups].map(([text, squares]) => [text, squares.join(', ')])
}

/** Says what is left to check after a scan. The reader can be sure and still be wrong. */
function describeCheck(unsureCount: number): string {
  if (unsureCount === 0) return 'No squares are marked. Compare the numbers with the paper card.'
  const marked = unsureCount === 1 ? '1 yellow square' : `${unsureCount} yellow squares`
  return `Check the ${marked}, then compare the rest with the paper card.`
}

export function CardEditor({ card, cardId, onSave, onCancel }: CardEditorProps) {
  const [entries, setEntries] = useState(() =>
    Array.from({ length: 25 }, (_, square) => card?.numbers[square]?.toString() ?? ''),
  )
  const [idEntry, setIdEntry] = useState(String(cardId))
  const [refusal, setRefusal] = useState<CardRefusal | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  /** The squares to check after a scan, or `null` when no card was scanned. */
  const [unsure, setUnsure] = useState<ReadonlySet<number> | null>(null)
  const returnFocusId = useRef('card-editor-title')
  const errorBySquare = new Map(refusal?.errors?.map((error) => [error.square, error]))

  // On opening, and on coming back from the scanner, show the person where they are.
  useEffect(() => {
    if (!isScanning) document.getElementById(returnFocusId.current)?.focus()
  }, [isScanning])

  function closeScanner(focusId: string) {
    returnFocusId.current = focusId
    setIsScanning(false)
  }

  function handleRead(scanned: string[], squaresToCheck: ReadonlySet<number>) {
    setEntries(scanned)
    setUnsure(squaresToCheck)
    setRefusal(null)
    closeScanner('card-editor-check')
  }

  function handleChange(square: number, value: string) {
    setEntries((current) => current.map((entry, i) => (i === square ? value : entry)))
    setUnsure((current) => current && new Set([...current].filter((other) => other !== square)))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setRefusal(onSave(entries.map(parseWholeNumber), parseWholeNumber(idEntry), unsure !== null))
  }

  function renderSquare(square: number) {
    if (square === CENTRE) {
      return (
        <div key={square} className="editor-free">
          Free
        </div>
      )
    }
    const error = errorBySquare.get(square)
    // A refused save is the more pressing problem, so its red replaces the yellow.
    const isUnsure = !error && unsure?.has(square)
    return (
      <input
        key={square}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={squareName(square)}
        aria-invalid={error !== undefined}
        aria-describedby={
          error ? 'card-editor-errors' : isUnsure ? 'card-editor-unsure' : undefined
        }
        title={error && describeProblem(error)}
        className={isUnsure ? 'unsure' : undefined}
        value={entries[square]}
        onChange={(event) => handleChange(square, event.target.value)}
        data-testid={`card-editor-square-${square}`}
      />
    )
  }

  if (isScanning) {
    return <CardScanner onRead={handleRead} onCancel={() => closeScanner('card-editor-scan')} />
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate data-testid="card-editor">
      <h2 id="card-editor-title" tabIndex={-1}>
        {card ? `Edit card ${cardId}` : `New card ${cardId}`}
      </h2>
      <label className="field">
        Card number
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={refusal?.cardIdProblem !== undefined}
          aria-describedby={refusal?.cardIdProblem ? 'card-editor-errors' : undefined}
          value={idEntry}
          onChange={(event) => setIdEntry(event.target.value)}
          data-testid="card-editor-number-input"
        />
      </label>
      <p className="hint">
        Scan the paper card with the camera, or type its 24 numbers. A scan replaces all 24 numbers
        and keeps the card number.
      </p>
      <button
        id="card-editor-scan"
        type="button"
        onClick={() => setIsScanning(true)}
        data-testid="card-editor-scan-button"
      >
        Scan card
      </button>
      <div role="status">
        {unsure && (
          <p
            id="card-editor-check"
            tabIndex={-1}
            className="message check"
            data-testid="card-editor-check"
          >
            {describeCheck([...unsure].filter((square) => !errorBySquare.has(square)).length)}
          </p>
        )}
      </div>
      <span id="card-editor-unsure" hidden>
        Needs a check
      </span>
      <div className="editor-grid">
        {COLUMN_RANGES.map(({ letter, min, max }) => (
          <div key={letter} className="editor-heading">
            <strong>{letter}</strong>
            <span>
              {min}-{max}
            </span>
          </div>
        ))}
        {entries.map((_, square) => renderSquare(square))}
      </div>
      <div role="alert" id="card-editor-errors" data-testid="card-editor-errors">
        {refusal && (
          <div className="message error">
            <p>{refusal.reason}</p>
            <ul>
              {refusal.cardIdProblem && (
                <li>
                  <strong>Card number:</strong> {refusal.cardIdProblem}
                </li>
              )}
              {groupErrors(refusal.errors ?? []).map(([text, squares]) => (
                <li key={text}>
                  <strong>{text}:</strong> {squares}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="button-row">
        <button type="button" onClick={onCancel} data-testid="card-editor-cancel-button">
          Cancel
        </button>
        <button type="submit" className="primary" data-testid="card-editor-save-button">
          Save card
        </button>
      </div>
    </form>
  )
}
