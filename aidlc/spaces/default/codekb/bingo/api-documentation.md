# API Documentation

## External APIs

None. The app offers no endpoints, calls no outside services and has no authentication. On the first scan it downloads its own reading files from `ocr/` on the site it was opened from.

## Browser APIs Used

| API | Where | Failure handling |
|---|---|---|
| `localStorage` | `src/storage/storage.ts` | Caught, logged with `console.error`, shown to the person |
| Camera (`getUserMedia`) | `src/scan/camera.ts` | Logged, reported as `refused`, `no-camera` or `not-offered`; typing is offered |
| Canvas 2D | `src/scan/camera.ts` | Logged and shown as a reading problem |
| Web Worker, through Tesseract.js | `src/scan/reader.ts` | Time limits; logged, reported as `load-failed` or `read-failed` |
| Focus and `document.activeElement` | `App`, `CardEditor`, `CardScanner`, `RulePicker`, `MatchPanel`, `ConfirmDialog` | A missing element is ignored |
| `Intl.ListFormat` | `MatchPanel` | None |

File and service worker APIs are not used.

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

Accepted card and rule changes also clear `drawn`, unless nothing changed. `addCard` gives the ID and `editCard` keeps it; no function changes a card's ID.

### Win Rules (`src/domain/rules.ts`)

`winningSquares(card, rule, drawn)`, `markedSquares(card, drawn)`, `winningPatterns(rule)`, `findRuleProblem(rule)`, `describeRule(rule)`, `SHAPES`, `MIN_HITS`, `MAX_HITS`.

### Card Reading (`src/scan/`)

| Export | Contract |
|---|---|
| `openCamera()` | A `Camera` (`show`, `takePicture`, `stop`), or a problem |
| `frameInPicture(view, frame, picture)`, `splitSquares(picture, frame)` | The framed area; its 25 squares |
| `cleanSquare(square)`, `encodePicture(picture)` | A square ready to read, or `null` when blank; a PGM image |
| `openReader(files?)` | A `CardReader`: `read(squares)` gives 25 readings or a reason; `close()` stops it for good |
| `buildScanResult(readings)` | `{ ok: true, entries, unsure }`, or `{ ok: false }` when nothing was read. Throws `RangeError` unless given 25 readings |

### Storage (`src/storage/storage.ts`)

| Export | Contract |
|---|---|
| `loadState()` | `{ state, problem }`; never writes; an empty state plus a message when the data is blocked or invalid |
| `saveState(state)` | `{ ok: true }` or `{ ok: false, reason }`; copies unreadable data to another key before writing over it |
| `STORAGE_KEY`, `UNREADABLE_KEY` | `bingo-cards:v1`, `bingo-cards:v1:unreadable` |

Card IDs are valid only when each is a positive whole number, used once, and below `nextCardId` (`src/storage/storage.ts:26`, `:78-79`). One that is not makes all saved data unreadable. `saveState` does not check the new state.

### Card Editor and Scanner Components

- `CardEditor({ card, cardId, onSave, onCancel })`: `card` is the card to change or `null`; `cardId` is only shown; `onSave(numbers)` returns a refusal (`reason`, optional `errors`) or `null`.
- `CardScanner({ onRead, onCancel })`: `onRead(entries, unsure)` receives the text of the 25 squares and the squares to check.

Their behaviour is described in [code-structure.md](code-structure.md).
