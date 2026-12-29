# API Documentation

## External APIs

None. The app offers no endpoints, calls no services and has no authentication.

## Browser APIs Used

| API | Where | Failure handling |
|---|---|---|
| `localStorage` | `src/storage/storage.ts` | Caught, logged with `console.error`, shown to the person |
| Focus and `document.activeElement` | `App`, `CardEditor`, `RulePicker`, `MatchPanel`, `ConfirmDialog` | A missing element is ignored |
| `Intl.ListFormat` | `MatchPanel` | None |

Camera, file, canvas, worker and service worker APIs are not used.

## Internal API

### Card (`src/domain/card.ts`)

| Export | Contract |
|---|---|
| `CARD_SIZE`, `SQUARE_COUNT`, `CENTRE`, `MAX_NUMBER` | 5, 25, 12, 75 |
| `COLUMN_RANGES`, `columnOf(square)` | Letter, lowest and highest number of each column |
| `squareName(square)` | "B row 1" |
| `parseWholeNumber(text)` | `null` for empty text, `NaN` for anything but a whole number, otherwise the number |
| `checkCard(values)` | `{ ok: true, numbers }`, or `{ ok: false, errors }` with every wrong square. Ignores the centre and returns it as `null`. Throws `RangeError` unless given exactly 25 values |

`checkCard` accepts `null` and `NaN`, so it can check a partly filled card; it reports those squares as `missing` and `not-whole`.

### Match (`src/domain/match.ts`)

Functions marked * return an `ActionResult`: `{ ok: true, state }` or `{ ok: false, reason, errors? }`.

| Function | Refused when |
|---|---|
| `addCard(state, numbers)` * | A match is `playing`, or a square is wrong |
| `editCard(state, cardId, numbers)` * | The same, or the card does not exist |
| `deleteCard(state, cardId)` * | A match is `playing`, or the card does not exist |
| `setRule(state, rule)` * | A match is `playing`, or the rule is unusable |
| `enterNumber(state, number)` * | The match is over, the number is not 1 to 75 or is repeated, or there are no cards |
| `removeNumber(state, number)` * | The number was not entered |
| `startNewMatch(state)` | Never |
| `createInitialState()`, `findWinners(state)`, `matchStatus(state)` | Not actions; they only return values |

Accepted card and rule changes also clear `drawn`, unless nothing changed.

### Win Rules (`src/domain/rules.ts`)

`winningSquares(card, rule, drawn)`, `markedSquares(card, drawn)`, `winningPatterns(rule)`, `findRuleProblem(rule)`, `describeRule(rule)`, `SHAPES`, `MIN_HITS`, `MAX_HITS`.

### Storage (`src/storage/storage.ts`)

| Export | Contract |
|---|---|
| `loadState()` | `{ state, problem }`; never writes; an empty state plus a message when the data is blocked or invalid |
| `saveState(state)` | `{ ok: true }` or `{ ok: false, reason }`; copies unreadable data to another key before writing over it |
| `STORAGE_KEY`, `UNREADABLE_KEY` | `bingo-cards:v1`, `bingo-cards:v1:unreadable` |

### Card Editor Component

`CardEditor({ card, cardId, onSave, onCancel })`: `card` is the card to change or `null`; `onSave(numbers)` returns a refusal (`reason`, optional `errors`) or `null`. Its behaviour is described in [code-structure.md](code-structure.md).
