# Code Structure

## Organization

One npm package, organized by layer under `src/`, with tests beside the code. 21 files, 2,554 lines including tests and styles.

| File | Lines | Class | Holds |
|---|---|---|---|
| `index.html` | 19 | Static | Page shell, viewport, inline icon |
| `src/main.tsx` | 15 | Configuration | Mounts `App` in strict mode |
| `src/App.tsx` | 191 | Controller | Shared state, screen switching, confirmations, saving |
| `src/components/CardEditor.tsx` | 136 | UI | Form for a card's 24 numbers |
| `src/components/CardGrid.tsx` | 61 | UI | Read-only card table |
| `src/components/CardList.tsx` | 86 | UI | All cards, with Add, Edit, Delete |
| `src/components/ConfirmDialog.tsx` | 59 | UI | Yes/no question over the screen |
| `src/components/MatchPanel.tsx` | 143 | UI | Drawn numbers, BINGO message |
| `src/components/RulePicker.tsx` | 171 | UI | Choice of way to win |
| `src/domain/types.ts` | 28 | Model | `Card`, `WinRule`, `AppState` |
| `src/domain/card.ts` | 85 | Domain | Card layout, text parsing, card checks |
| `src/domain/match.ts` | 131 | Domain | Every state change; winners and status |
| `src/domain/rules.ts` | 110 | Domain | Winning patterns and rule checks |
| `src/storage/storage.ts` | 145 | Repository | Load, check and save |
| `src/styles.css` | 448 | Static | All styles |
| `src/test-helpers.ts`, `src/test-setup.ts` | 27 | Test | Valid-card builder; reset between tests |
| Five `*.test.ts(x)` files | 718 | Test | See [code-quality-assessment.md](code-quality-assessment.md) |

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
- Entries are 25 strings in local state, filled once at mount from `card.numbers`, or empty (`:52-54`). There is no property for passing in other starting numbers.
- Each square is a text input with `inputMode="numeric"`, labelled like "B row 1" (`:76-91`). There is no maximum length, no automatic move to the next square, and nothing is checked while typing.
- Save parses every entry with `parseWholeNumber` and calls `onSave`. `NaN` stands for text that is not a whole number.
- Wrong squares get `aria-invalid`, a red border and a tooltip, and are listed by problem below the grid. The marks stay until the next Save, even if the number is corrected.
- Problems reported: `missing`, `not-whole`, `out-of-range`, `repeated` (`src/domain/card.ts:20`).

## Styling and Mobile Layout

`src/styles.css` is one plain global stylesheet with CSS variables; there is no CSS framework, no preprocessor and no media query.

- Single column, at most 720px wide, 12px padding. Light theme only.
- Buttons and text inputs are at least 48px high, with 16px text so iPhones do not zoom in on focus.
- The editor grid is five equal columns, at most 420px wide with 6px gaps.
- Actions sit in a two-column `.button-row`; the main action has the `primary` class.
- Reusable classes: `.panel`, `.panel-header`, `.message.error`, `.hint`, `.visually-hidden`, `.dialog`.
- No styles exist for images, video or file inputs. Text-input styles apply only to `input[type='text']`.

## Accessibility Conventions

Focus moves to a screen's title when it opens and back to the starting element when it closes. Errors use `role="alert"`, and the BINGO message is a live region. The dialog makes the rest of the page inert and closes on Escape.
