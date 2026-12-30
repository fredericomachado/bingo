# API Documentation

## External APIs

None. The app offers no endpoints, calls no outside services and has no authentication. On the first scan it downloads its own reading files from `ocr/` on the site it was opened from (`src/scan/reader.ts:28-31`): `worker.min.js`, one `tesseract-core…-lstm.wasm.js` file picked for the device, and `eng.traineddata.gz`.

## Browser APIs Used

| API | Where | Failure handling |
|---|---|---|
| `localStorage` | `src/storage/storage.ts` | Caught, logged with `console.error`, shown to the person |
| Camera (`getUserMedia`) | `src/scan/camera.ts` | Logged, reported as `refused`, `no-camera` or `not-offered`; typing is offered. A browser without the API gives `not-offered` with no log |
| Canvas 2D | `src/scan/camera.ts` | Logged and shown as a reading problem |
| Web Worker, through Tesseract.js | `src/scan/reader.ts` | Time limits; logged, reported as `load-failed` or `read-failed` |
| Focus and `document.activeElement` | `App`, `CardEditor`, `CardScanner`, `RulePicker`, `MatchPanel`, `ConfirmDialog` | A missing element is ignored |
| `Intl.ListFormat`, always English | `src/components/MatchPanel.tsx:22` | None |

File, service worker, cookie, history, `fetch` and `sendBeacon` APIs are not used by the app's own code. Nothing reads `navigator.language` or changes `document.title` or the page's `lang`.

## Internal API

### Card (`src/domain/card.ts`)

| Export | Contract |
|---|---|
| `CARD_SIZE`, `SQUARE_COUNT`, `CENTRE`, `MAX_NUMBER` | 5, 25, 12, 75 |
| `COLUMN_RANGES`, `columnOf(square)` | Letter, lowest and highest number of each column |
| `squareName(square)` | English name, "B row 1" |
| `parseWholeNumber(text)` | `null` for empty text, `NaN` for anything but a whole number, otherwise the number |
| `checkCard(values)` | `{ ok: true, numbers }`, or `{ ok: false, errors }` with every wrong square. Ignores the centre and returns it as `null`. Throws `RangeError` unless given exactly 25 values |

`checkCard` accepts `null` and `NaN`, so it can check a partly filled card; it reports those squares as `missing` and `not-whole`.

### Match (`src/domain/match.ts`)

Functions marked * return an `ActionResult`: `{ ok: true, state }`, or a `Refusal` `{ ok: false, reason, errors?, cardIdProblem? }`.

| Function | Refused when |
|---|---|
| `addCard(state, numbers, id?)` * | A match is `playing`, a square is wrong, or the card number is unusable. `id` defaults to `nextCardId` |
| `editCard(state, cardId, numbers, newId?)` * | The same, or the card does not exist. `newId` defaults to `cardId` |
| `deleteCard(state, cardId)` * | A match is `playing`, or the card does not exist |
| `setRule(state, rule)` * | A match is `playing`, or the rule is unusable |
| `enterNumber(state, number)` * | The match is over, the number is not 1 to 75 or is repeated, or there are no cards |
| `removeNumber(state, number)` * | The number was not entered |
| `startNewMatch(state)` | Never |
| `createInitialState()`, `findWinners(state)`, `matchStatus(state)` | Not actions; they only return values |

- A refusal mixes codes and text: `errors` holds codes, while `reason` and `cardIdProblem` are finished English sentences.
- A card number is unusable when it is not a whole number from 1 to `MAX_CARD_ID` (999999), or another card has it. `null` (empty) and `NaN` are refused too. Wrong squares and a wrong number are reported together.
- Accepted card and rule changes also clear `drawn`, unless nothing changed or only a card's number did.
- `nextCardId` becomes the higher of itself and the saved card number plus one.

### Win Rules (`src/domain/rules.ts`)

`winningSquares(card, rule, drawn)`, `markedSquares(card, drawn)`, `winningPatterns(rule)`, `findRuleProblem(rule)`, `describeRule(rule)`, `SHAPES`, `MIN_HITS`, `MAX_HITS`.

`describeRule` and `SHAPES[…].label` give English names. `findRuleProblem` gives an English sentence or `null`.

### Card Reading (`src/scan/`)

| Export | Contract |
|---|---|
| `openCamera()` | A `Camera` (`show`, `takePicture`, `stop`), or a problem code |
| `frameInPicture(view, frame, picture)`, `splitSquares(picture, frame)` | The framed area; its 25 squares |
| `cleanSquare(square)`, `encodePicture(picture)` | A square ready to read, or `null` when blank; a PGM image |
| `openReader(files?)` | A `CardReader`: `read(squares)` gives 25 readings or a reason code; `close()` stops it for good |
| `buildScanResult(readings)` | `{ ok: true, entries, unsure }`, or `{ ok: false }` when nothing was read. Throws `RangeError` unless given 25 readings |

### Storage (`src/storage/storage.ts`)

| Export | Contract |
|---|---|
| `loadState()` | `{ state, problem }`; never writes; an empty state plus an English message when the data is blocked or invalid |
| `saveState(state)` | `{ ok: true }` or `{ ok: false, reason }` with an English reason; copies unreadable data to another key before writing over it. Does not check the new state |
| `STORAGE_KEY`, `UNREADABLE_KEY` | `bingo-cards:v1`, `bingo-cards:v1:unreadable` |

### Card Editor and Scanner Components

- `CardEditor({ card, cardId, onSave, onCancel })`: `card` is the card to change or `null`; `cardId` is its number or the suggested one; `onSave(numbers, newId)` returns a refusal (`reason`, optional `errors` and `cardIdProblem`) or `null`.
- `CardScanner({ onRead, onCancel })`: `onRead(entries, unsure)` receives the text of the 25 squares and the squares to check.

Their behaviour is described in [code-structure.md](code-structure.md#card-entry-in-detail).

## Saved Data

| Key | Content |
|---|---|
| `bingo-cards:v1` | The whole `AppState` as JSON; the version is only in the key |
| `bingo-cards:v1:unreadable`, then `:2`, `:3`, … | Copies of data that could not be read |

Example: `{"cards":[…],"nextCardId":4,"rule":{"kind":"shape","shape":"corners"},"drawn":[40,2]}`

`readState` (`storage.ts:66-86`) checks every part. One wrong part makes all saved data unreadable, and the app starts empty:

- `cards`: each card passes `checkCard` and has `null` in the centre. Each ID is a positive whole number, used once, and below `nextCardId` (`:26`, `:78-79`).
- `rule`: a known `kind` with usable values. `findRuleProblem` is only compared with `null` here (`:58`).
- `drawn`: numbers from 1 to 75 without repeats.

Extra fields are ignored when loading and are gone after the next save.

### What a saved language would touch

Nothing about language is saved today. Two ways exist:

| Option | Touches | Effect |
|---|---|---|
| New field in `AppState` | `types.ts`, `match.ts:35-37`, `readState`, and tests that compare the whole state | Data saved today has no field, so it must be optional when loading. The language is lost together with unreadable cards |
| Separate key | A new read and write in `storage.ts`, with its own check | Card data stays as it is, and the language survives unreadable cards. An earlier check script allows only `bingo-cards:v1` in storage; see [code-quality-assessment.md](code-quality-assessment.md#browser-check-scripts) |

In both cases an unknown value and blocked storage need a fallback, and the language must be known before the load problem is shown. Storage is shared by host name (see [architecture.md](architecture.md#data-model)), so a new key should keep the `bingo-cards` start.
