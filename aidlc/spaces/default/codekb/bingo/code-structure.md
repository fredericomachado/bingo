# Code Structure

## Organization

One npm package, organized by layer under `src/`, with tests beside the code.

| File | Lines | Class | Holds |
|---|---|---|---|
| `index.html` | 19 | Static | Page shell, viewport, inline icon |
| `vite.config.ts` | 92 | Configuration | Build and test settings; plugin that publishes the reading files |
| `src/main.tsx` | 15 | Configuration | Mounts `App` in strict mode |
| `src/App.tsx` | 191 | Controller | Shared state, screen switching, confirmations, saving |
| `src/components/CardEditor.tsx` | 198 | UI | Form for a card's 24 numbers; opens the scanner |
| `src/components/CardScanner.tsx` | 183 | UI | Live camera view, taking the picture, scan problems |
| `src/components/CardGrid.tsx` | 61 | UI | Read-only card table |
| `src/components/CardList.tsx` | 86 | UI | All cards, with Add, Edit, Delete |
| `src/components/ConfirmDialog.tsx` | 59 | UI | Yes/no question over the screen |
| `src/components/MatchPanel.tsx` | 143 | UI | Drawn numbers, BINGO message |
| `src/components/RulePicker.tsx` | 171 | UI | Choice of way to win |
| `src/domain/types.ts` | 28 | Model | `Card`, `WinRule`, `AppState` |
| `src/domain/card.ts` | 85 | Domain | Card layout, text parsing, card checks |
| `src/domain/match.ts` | 131 | Domain | Every state change; winners and status |
| `src/domain/rules.ts` | 110 | Domain | Winning patterns and rule checks |
| `src/scan/camera.ts` | 78 | Service | Opens the camera, takes a picture |
| `src/scan/picture.ts` | 308 | Service | Cuts out and cleans the 25 squares |
| `src/scan/reader.ts` | 155 | Service | Loads Tesseract.js and reads the squares |
| `src/scan/result.ts` | 47 | Service | Turns readings into entries and unsure squares |
| `src/storage/storage.ts` | 145 | Repository | Load, check and save |
| `src/styles.css` | 492 | Static | All styles |
| `src/test-helpers.ts`, `src/test-setup.ts` | 28 | Test | Valid-card builder; reset between tests |
| `src/scan/fixtures/` | - | Test | Four generated card pictures, their numbers, and the script that makes them |
| 11 `*.test.ts(x)` files | 1,363 | Test | See [code-quality-assessment.md](code-quality-assessment.md) |

## Code Patterns

- **Refusals, not exceptions**: actions return `{ ok: true, ... }` or `{ ok: false, reason, errors? }`. Exceptions are kept for programming errors.
- **Immutable state**: domain functions return a new `AppState`, or the same object when nothing changed; `App` compares by identity to skip saving.
- **Screen contract**: `CardEditor` and `RulePicker` take a starting value, `onSave` (returns a refusal or `null`) and `onCancel`.
- **Naming**: components and their files in PascalCase, other files in lower case; named exports only; each component exports its props interface.
- **Style**: no semicolons, single quotes, two-space indent, relative imports without file extensions.
- **Test IDs**: `data-testid` as `{component}-{element}`, for example `card-editor-square-0`.

## Card Entry in Detail

`src/components/CardEditor.tsx`:

- Opens from "Add card" (`card: null`) or a card's "Edit" button. Saved cards can be edited, all 24 squares at once.
- The title shows the card's ID as text: "Edit card 3" or "New card 4" (`:134-136`). `onSave` sends only the numbers (`:24`).
- Entries are 25 strings in local state, filled once at mount from `card.numbers`, or empty (`:60-62`).
- "Scan card" shows `CardScanner` in place of the form. A scan replaces every entry (`:80-85`); cancelling it keeps them.
- After a scan, unsure squares are yellow and a message says how many to check. Changing a square clears its yellow (`:87-90`).
- Each square is a text input with `inputMode="numeric"`, labelled like "B row 1" (`:108-125`). There is no maximum length, no automatic move to the next square, and nothing is checked while typing.
- Save parses every entry with `parseWholeNumber` and calls `onSave`. `NaN` stands for text that is not a whole number.
- Wrong squares get `aria-invalid`, a red border and a tooltip, and are listed by problem below the grid. The marks stay until the next Save or scan, even if the number is corrected.
- Problems reported: `missing`, `not-whole`, `out-of-range`, `repeated` (`src/domain/card.ts:20`).

## Card Reading in Detail

1. `camera.ts` asks for the back camera and gives a greyscale picture. The picture stays in memory only.
2. `picture.ts` finds the part behind the on-screen frame, cuts it into 25 squares, and leaves only each number, black on white.
3. `reader.ts` loads Tesseract.js on demand, allows digits only, and skips the centre and blank squares. It gives up after 90 seconds without progress on loading, or 20 seconds on one square.
4. `result.ts` marks a square as unsure when the confidence is below 80 or the number breaks a card rule.

Only the 25 squares are read; anything else printed on the card is not.

## Styling and Mobile Layout

`src/styles.css` is one plain global stylesheet with CSS variables; there is no CSS framework, no preprocessor and no media query.

- Single column, at most 720px wide, 12px padding. Light theme only.
- Buttons and text inputs are at least 48px high, with 16px text so iPhones do not zoom in on focus.
- The editor grid is five equal columns, at most 420px wide with 6px gaps.
- Actions sit in a two-column `.button-row`; the main action has the `primary` class.
- Reusable classes: `.panel`, `.panel-header`, `.message.error`, `.message.check`, `.hint`, `.visually-hidden`, `.dialog`.
- The scanner has its own `.scan-view` and `.scan-frame`. `frameInPicture` relies on `object-fit: cover` there.
- Text-input styles apply only to `input[type='text']`.

## Accessibility Conventions

Focus moves to a screen's title when it opens and back to the starting element when it closes; after a scan it moves to the check message. Errors use `role="alert"`, and the BINGO message is a live region. The dialog makes the rest of the page inert and closes on Escape.
