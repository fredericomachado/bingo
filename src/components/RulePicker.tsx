import { type FormEvent, useEffect, useRef, useState } from 'react'
import { CENTRE, parseWholeNumber, SQUARE_COUNT, squareName } from '../domain/card'
import { describeRule, MAX_HITS, MIN_HITS, SHAPES } from '../domain/rules'
import type { ShapeName, WinRule } from '../domain/types'

export interface RulePickerProps {
  rule: WinRule
  /** Returns why the way to win was refused, or `null` when it was accepted. */
  onSave: (rule: WinRule) => string | null
  onCancel: () => void
}

type Choice = Exclude<WinRule['kind'], 'shape'> | ShapeName

const ALL_SQUARES = Array.from({ length: SQUARE_COUNT }, (_, square) => square)
const SHAPE_NAMES = Object.keys(SHAPES) as ShapeName[]

const OPTIONS: { choice: Choice; label: string; note?: string; preview?: number[] }[] = [
  {
    choice: 'horizontal',
    label: describeRule({ kind: 'horizontal' }),
    note: 'Any one row',
    preview: [5, 6, 7, 8, 9],
  },
  {
    choice: 'vertical',
    label: describeRule({ kind: 'vertical' }),
    note: 'Any one column',
    preview: [1, 6, 11, 16, 21],
  },
  {
    choice: 'diagonal',
    label: describeRule({ kind: 'diagonal' }),
    note: 'Either diagonal',
    preview: [0, 6, 12, 18, 24],
  },
  { choice: 'full', label: describeRule({ kind: 'full' }), preview: ALL_SQUARES },
  ...SHAPE_NAMES.map((shape) => ({
    choice: shape,
    label: SHAPES[shape].label,
    preview: SHAPES[shape].squares,
  })),
  { choice: 'custom', label: 'Draw your own shape' },
  { choice: 'hits', label: 'Number of hits', note: 'Anywhere on the card' },
]

function ShapePreview({ squares }: { squares: readonly number[] }) {
  return (
    <span className="shape-preview" aria-hidden="true">
      {ALL_SQUARES.map((square) => (
        <span key={square} className={squares.includes(square) ? 'on' : undefined} />
      ))}
    </span>
  )
}

export function RulePicker({ rule, onSave, onCancel }: RulePickerProps) {
  const [choice, setChoice] = useState<Choice>(rule.kind === 'shape' ? rule.shape : rule.kind)
  const [squares, setSquares] = useState(rule.kind === 'custom' ? rule.squares : [])
  const [hits, setHits] = useState(rule.kind === 'hits' ? String(rule.count) : '')
  const [problem, setProblem] = useState<string | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => titleRef.current?.focus(), [])

  function buildRule(): WinRule {
    switch (choice) {
      case 'horizontal':
      case 'vertical':
      case 'diagonal':
      case 'full':
        return { kind: choice }
      case 'custom':
        return { kind: 'custom', squares: [...squares].sort((a, b) => a - b) }
      case 'hits':
        return { kind: 'hits', count: parseWholeNumber(hits) ?? Number.NaN }
      default:
        return { kind: 'shape', shape: choice }
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setProblem(onSave(buildRule()))
  }

  function toggleSquare(square: number) {
    setProblem(null)
    setSquares((current) =>
      current.includes(square) ? current.filter((s) => s !== square) : [...current, square],
    )
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate data-testid="rule-picker">
      <h2 ref={titleRef} tabIndex={-1} id="rule-picker-title">
        How to win
      </h2>
      <div className="rule-options" role="radiogroup" aria-labelledby="rule-picker-title">
        {OPTIONS.map((option) => (
          <label key={option.choice} className="rule-option">
            <input
              type="radio"
              name="rule"
              checked={choice === option.choice}
              onChange={() => {
                setChoice(option.choice)
                setProblem(null)
              }}
              data-testid={`rule-picker-${option.choice}-option`}
            />
            <span className="rule-label">
              {option.label}
              {option.note && <small>{option.note}</small>}
            </span>
            {option.preview && <ShapePreview squares={option.preview} />}
          </label>
        ))}
      </div>

      {choice === 'custom' && (
        <div>
          <p id="rule-picker-draw-hint">Tap the squares that must be marked to win.</p>
          <div className="draw-grid" role="group" aria-labelledby="rule-picker-draw-hint">
            {ALL_SQUARES.map((square) => (
              <button
                key={square}
                type="button"
                aria-label={square === CENTRE ? 'Free centre' : squareName(square)}
                aria-pressed={squares.includes(square)}
                onClick={() => toggleSquare(square)}
                data-testid={`rule-picker-square-${square}`}
              >
                {square === CENTRE ? '★' : squares.includes(square) ? '✓' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {choice === 'hits' && (
        <label className="field">
          Hits needed to win ({MIN_HITS} to {MAX_HITS})
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={hits}
            onChange={(event) => {
              setHits(event.target.value)
              setProblem(null)
            }}
            data-testid="rule-picker-hits-input"
          />
        </label>
      )}

      <div role="alert" data-testid="rule-picker-problem">
        {problem && <p className="message error">{problem}</p>}
      </div>
      <div className="button-row">
        <button type="button" onClick={onCancel} data-testid="rule-picker-cancel-button">
          Cancel
        </button>
        <button type="submit" className="primary" data-testid="rule-picker-save-button">
          Use this
        </button>
      </div>
    </form>
  )
}
