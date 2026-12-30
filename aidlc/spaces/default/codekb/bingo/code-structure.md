# Code Structure

## Organization

One npm package, organized by layer under `src/`, with tests beside the code.

| File | Lines | Class | Holds |
|---|---|---|---|
| `README.md` | 58 | Documentation | Guide for people who use the app |
| `index.html` | 19 | Static | Page shell, viewport, inline icon |
| `vite.config.ts` | 92 | Configuration | Build and test settings; plugin that publishes the reading files |
| `src/main.tsx` | 15 | Configuration | Mounts `App` in strict mode |
| `src/App.tsx` | 195 | Controller | Shared state, screen switching, confirmations, saving |
| `src/components/CardEditor.tsx` | 222 | UI | Form for a card's number and its 24 squares; opens the scanner |
| `src/components/CardScanner.tsx` | 183 | UI | Live camera view, taking the picture, scan problems |
| `src/components/CardGrid.tsx` | 61 | UI | Read-only card table |
| `src/components/CardList.tsx` | 86 | UI | All cards, with Add, Edit, Delete |
| `src/components/ConfirmDialog.tsx` | 59 | UI | Yes/no question over the screen |
| `src/components/MatchPanel.tsx` | 143 | UI | Drawn numbers, BINGO message |
| `src/components/RulePicker.tsx` | 171 | UI | Choice of way to win |
| `src/domain/types.ts` | 31 | Model | `Card`, `WinRule`, `AppState` |
| `src/domain/card.ts` | 85 | Domain | Card layout, text parsing, card checks |
| `src/domain/match.ts` | 180 | Domain | Every state change; card number checks; winners and status |
| `src/domain/rules.ts` | 110 | Domain | Winning patterns and rule checks |
| `src/scan/camera.ts` | 78 | Service | Opens the camera, takes a picture |
| `src/scan/picture.ts` | 308 | Service | Cuts out and cleans the 25 squares |
| `src/scan/reader.ts` | 155 | Service | Loads Tesseract.js and reads the squares |
| `src/scan/result.ts` | 47 | Service | Turns readings into entries and unsure squares |
| `src/storage/storage.ts` | 145 | Repository | Load, check and save |
| `src/styles.css` | 492 | Static | All styles |
| `src/test-helpers.ts`, `src/test-setup.ts` | 28 | Test | Valid-card builder; reset between tests |
| `src/scan/fixtures/` | - | Test | Four generated card pictures, their numbers, and the script that makes them |
| 11 `*.test.ts(x)` files | 1,576 | Test | See [code-quality-assessment.md](code-quality-assessment.md#tests) |

## Code Patterns

- **Refusals, not exceptions**: actions return `{ ok: true, ... }` or `{ ok: false, reason, ... }`. Exceptions are kept for programming errors.
- **Immutable state**: domain functions return a new `AppState`, or the same object when nothing changed; `App` compares by identity to skip saving.
- **Screen contract**: `CardEditor` and `RulePicker` take a starting value, `onSave` (returns a refusal or `null`) and `onCancel`.
- **Naming**: components and their files in PascalCase, other files in lower case; named exports only; each component exports its props interface, except `App`, which has none.
- **Style**: no semicolons, single quotes, two-space indent, relative imports without file extensions.
- **Test IDs**: `data-testid` as `{component}-{element}`, for example `card-editor-square-0`.
- **Browser access at the edges**: `localStorage` only in `storage.ts`, camera only in `camera.ts`, downloads only in `reader.ts`.

## Page Entry in Detail

- `index.html` holds the page's only `<head>`: character set, viewport, theme colour, phone-number detection off, inline icon and a fixed title. The page language is fixed too, and there is no description.
- `src/main.tsx` runs once per page load. No test imports it. `App` runs once per mount, which in tests means once per rendered test.

What loading does as a whole is in [architecture.md](architecture.md#what-loading-the-page-does).

## Visible Text

This is all the text a person sees or a screen reader reads. There is no message list in the code: the text is spread over 12 source files and `index.html`. "N" stands for a number.

| File | Lines | Text |
|---|---|---|
| `index.html` | 2, 12, 16 | `lang="en"`; title "Bingo Cards"; `noscript` sentence, which no script can translate |
| `src/App.tsx` | 25 | Warning that a finished match is cleared |
| | 77, 90, 91, 98 | "Save and start new match"; "Change card N?", "Add card N?", "Change how to win?" |
| | 107-109 | Delete title, message and button |
| | 130-132 | New match title, message and button |
| | 141 | Heading "Bingo Cards" |
| `CardEditor.tsx` | 36-42 | Four square problems |
| | 58-60 | What to check after a scan |
| | 106, 140, 143 | "Free"; "Edit card N" / "New card N"; "Card number" |
| | 156-157, 165, 180 | Hint; "Scan card"; hidden "Needs a check" |
| | 200, 205, 214, 217 | "Card number:"; problem followed by a colon; "Cancel"; "Save card" |
| `CardScanner.tsx` | 18-29 | Six problem sentences |
| | 31-35 | Two progress sentences |
| | 124, 129, 137 | "Scan card"; hint; label of the live view |
| | 157, 167, 177 | "Type the numbers" / "Cancel"; "Take picture"; "Try again" |
| `CardGrid.tsx` | 34, 37, 38, 44 | Hidden "Free", " marked", " winning"; "Numbers of card N" |
| `CardList.tsx` | 27, 35, 40, 43 | "Cards (N)"; "Add card"; locked hint; first card hint |
| | 56, 57 | "Card N"; " BINGO" |
| | 63, 68, 72, 77 | "Edit card N" / "Edit"; "Delete card N" / "Delete" |
| `ConfirmDialog.tsx` | 45 | "Cancel" |
| `MatchPanel.tsx` | 21-22 | "Card N wins" / "Cards N and N win" |
| | 44, 55, 61, 68, 71 | "Match"; "New match"; "To win:"; "Change how to win" / "Change" |
| | 78, 84, 109, 118 | "BINGO!"; "Drawn number (1 to 75)"; "Enter"; match over hint |
| | 122, 123, 129 | "Numbers entered (N)"; list label; "Remove N" |
| `RulePicker.tsx` | 22, 28, 34, 43, 44 | Notes under options; "Draw your own shape"; "Number of hits" |
| | 97, 123, 129 | "How to win"; hint; "Free centre" |
| | 143, 163, 166 | "Hits needed to win (1 to 24)"; "Cancel"; "Use this" |
| `src/domain/card.ts` | 37 | Square name, "B row 1" |
| `src/domain/match.ts` | 33, 73, 75, 89, 93, 95, 124, 143, 165, 168, 170, 172, 178 | Refusal sentences |
| `src/domain/rules.ts` | 21-23, 31-36 | Three line names, six shape names |
| | 58, 65, 68 | Rule problems |
| | 77, 81, 83 | "Full card"; "Your own shape"; "1 hit" / "N hits" |
| `src/storage/storage.ts` | 98-99, 109-110, 141-142 | Load blocked; load unreadable; save failed |

- `aria-label` is at `CardEditor.tsx:119`, `CardScanner.tsx:137`, `CardGrid.tsx:44`, `CardList.tsx:63,72`, `MatchPanel.tsx:68,123,129` and `RulePicker.tsx:129`. The one `title` is at `CardEditor.tsx:124`. There is no `placeholder` or `alt`.
- Some refusals cannot appear in normal use: the controls are disabled first (`match.ts:33,165`), or `App` drops the reason (`match.ts:143,178`; `App.tsx:104,123`).
- Console, thrown and build messages are for developers and are not listed.

### Assembled text

| Kind | Where |
|---|---|
| One or many | `rules.ts:83` (hits), `CardEditor.tsx:59` (yellow squares), `MatchPanel.tsx:21-22` (winners) |
| List with "and" | `MatchPanel.tsx:22`, `Intl.ListFormat('en')`, the only locale-aware call |
| Phrase put inside a sentence | `CardEditor.tsx:59-60` |
| Two messages joined | `App.tsx:105-108` |
| Colon added in the markup | `MatchPanel.tsx:61`, `CardEditor.tsx:200,205`; French normally puts a space before a colon |
| Squares joined with ", " | `CardEditor.tsx:53` |
| Word added after a number | `CardGrid.tsx:37-38`, `CardList.tsx:56-57` |

Numbers are shown as plain digits, also 999999. No dates or decimals are shown.

### Text in logic and in state

- Logic compares codes such as `horizontal`, `corners` and `missing`, not labels. The one exception is `groupErrors` (`CardEditor.tsx:47-54`): it groups by the shown text, which is also the React key at line 204.
- Fixed when the file loads: `App.tsx:25`, `CardScanner.tsx:18-35`, `RulePicker.tsx:18-45`, `match.ts:33`, `rules.ts:20-37`.
- Kept in React state as finished text: `App.tsx:28,30,32`, `CardEditor.tsx:68`, `MatchPanel.tsx:28`, `RulePicker.tsx:61`.

Text in the last two groups does not change by itself when a language changes.

### B-I-N-G-O letters

`COLUMN_RANGES` in `card.ts:12-18` holds the five letters with their number ranges. The letters are headings in `CardGrid` (`:47-51`) and `CardEditor` (`:183-190`), and part of square names and range errors (`CardEditor.tsx:42`). They are also React keys. Checks use the square's position and the range. The letters are not saved and not scanned.

## Card Entry in Detail

`src/components/CardEditor.tsx`:

- Opens from "Add card" (`card: null`) or a card's "Edit" button. Saved cards can be edited, all 24 squares at once.
- The title shows the starting card number: "Edit card 3" or "New card 4" (`:139-141`).
- "Card number" is a text input filled with the card's number, or the suggested one (`:67`, `:142-154`).
- Entries are 25 strings in local state, filled once at mount from `card.numbers`, or empty (`:64-66`).
- "Scan card" shows `CardScanner` in place of the form. A scan replaces every entry but keeps the card number (`:85-90`); cancelling it keeps everything.
- After a scan, unsure squares are yellow and a message says how many to check. Changing a square clears its yellow (`:92-95`).
- Each square is a text input with `inputMode="numeric"`, labelled with its square name (`:113-130`). There is no maximum length, no automatic move to the next square, and nothing is checked while typing.
- Save parses every entry with `parseWholeNumber` and calls `onSave(numbers, newId)`. `NaN` stands for text that is not a whole number.
- Wrong fields get `aria-invalid` and a red border (squares also a tooltip), and are listed by problem below the grid. The marks stay until the next Save or scan, even if the entry is corrected.
- Problems reported for squares: `missing`, `not-whole`, `out-of-range`, `repeated` (`src/domain/card.ts:20`). For the card number: out of range or not a whole number, or already used (`src/domain/match.ts:71-76`).

## Card Reading in Detail

1. `camera.ts` asks for the back camera and gives a greyscale picture. The picture stays in memory only.
2. `picture.ts` finds the part behind the on-screen frame, cuts it into 25 squares, and leaves only each number, black on white.
3. `reader.ts` loads Tesseract.js on demand and skips the centre and blank squares. It gives up after 90 seconds without progress on loading, or 20 seconds on one square.
4. `result.ts` marks a square as unsure when the confidence is below 80 or the number breaks a card rule.

Only the 25 squares are read; anything else printed on the card, such as its number or the letters, is not.

**Digits only**: the reader loads the `eng` data (`reader.ts:75`) but allows only `0123456789` (`reader.ts:89`), and `result.ts:34` removes everything else. It does not depend on the app's language and needs no other data for one.

## Styling and Mobile Layout

`src/styles.css` is one plain global stylesheet with CSS variables; there is no CSS framework, no preprocessor and no media query.

- Single column, at most 720px wide, 12px padding. Light theme only.
- Buttons and text inputs are at least 48px high, with 16px text so iPhones do not zoom in on focus.
- The editor grid is five equal columns, at most 420px wide with 6px gaps.
- Actions sit in a two-column `.button-row`; the main action has the `primary` class.
- Reusable classes: `.panel`, `.panel-header`, `.field`, `.message.error`, `.message.check`, `.hint`, `.visually-hidden`, `.dialog`.
- The scanner has its own `.scan-view` and `.scan-frame`. `frameInPicture` relies on `object-fit: cover` there.
- Text-input styles apply only to `input[type='text']`.
- There is no footer, about page or place for small print.
- Fonts come from the phone (`:14`), so accented letters need no extra files.

### Room for longer words at 360 px

These sizes are worked out from the stylesheet, not measured. A panel has 312 px inside.

| Place | Room for text | Risk with longer words |
|---|---|---|
| Edit and Delete on a card tile (`styles.css:260-282`) | About 57 px each, two tiles side by side | High: a single word such as "Supprimer" is likely wider, and buttons do not break words |
| Panel headers (`styles.css:89-98`): "New match", "Change", "Add card" | The button keeps its full width | Medium: a long label squeezes the heading |
| Enter button (`styles.css:206-211`) | Grows with its label | Medium: the number field gets narrower |
| Two-button rows (`styles.css:161-165`) | About 122 px each; 114 px in the dialog | Low: labels wrap between words, so rows get taller |
| "Free" in the editor (`styles.css:341-370`) | About 57 px | Low |
| Ways to win (`styles.css:412-433`) | About 227 px | Low: text wraps |

`p`, `li` and `h3` break long words (`styles.css:58-62`). `h1`, `h2` and buttons do not.

## Accessibility Conventions

Focus moves to a screen's title when it opens and back to the starting element when it closes; after a scan it moves to the check message. Errors use `role="alert"`, and the BINGO message is a live region. The dialog makes the rest of the page inert and closes on Escape.
