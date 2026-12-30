# Developer Scan: bingo

Full rescan at commit 98320a6bff0bd537653ffd7b6367dac17191dc50. Nothing was run: every fact below comes from reading the files.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `src/` (all TypeScript, TSX, CSS and test files, `src/scan/fixtures/make-fixtures.mjs` and `cards.json`)
  - `index.html`
  - `package.json`
  - `tsconfig.json`
  - `vite.config.ts`
  - `.github/workflows/deploy.yml`
  - `README.md`
  - `.gitignore` (the project's own lines)
- **Skimmed only**:
  - `package-lock.json` (only the versions of the direct packages and `tesseract.js-core`)
- **Left out**:
  - `node_modules/` (installed packages)
  - `dist/` (build output)
  - `src/scan/fixtures/*.pgm.gz` (four compressed test pictures; binary, not opened as pictures)
  - AI-DLC's own install, including `.gitattributes` and `.mcp.json`, which hold only its entries

### Packages Found

- `bingo-cards` 1.0.0: private single-page web app, TypeScript and React. It keeps bingo cards, marks drawn numbers and announces winners.
- Folders: `src/components/` (screens), `src/domain/` (rules), `src/scan/` (camera and digit reading), `src/storage/` (saved data).

### Build System

- **Type**: npm with Vite.
- **Config Files**: `package.json`, `vite.config.ts` (also the Vitest config), `tsconfig.json`.
- **Build Dependencies**: one package only. A plugin in `vite.config.ts:12-76` publishes the reading files from `node_modules` under `ocr/`.

### APIs Discovered

- No HTTP API and no server.
- Internal: domain actions in `src/domain/match.ts`, storage in `src/storage/storage.ts`, scan functions in `src/scan/`.
- Browser: `localStorage`, `getUserMedia`, canvas, `Intl.ListFormat`, Web Worker (through Tesseract.js).

### Frameworks & Libraries

- React and React DOM 19.3.1, Tesseract.js 7.0.0, `@tesseract.js-data/eng` 1.0.0.
- Vite 8.4.6, Vitest 5.1.2, TypeScript 7.1.2, jsdom 28.1.0, Testing Library.
- No translation library.

### Test Coverage

- **Test Directories**: tests sit beside the source in `src/`; 11 test files, 105 test definitions (139 cases when `it.each` rows are counted; counted from the code).
- **Test Frameworks**: Vitest, Testing Library, jsdom.
- **Coverage Config**: absent.

### Code Quality Indicators

- **Linting**: none configured. `tsc` runs in strict mode.
- **CI/CD**: `.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`.
- **Documentation**: `README.md` is a user guide in English; doc comments are short and explain reasons.

### Technical Debt Signals

- User text is written directly in 12 source files and in `index.html`; there is no message catalogue.
- Domain and storage return finished English sentences, not codes (`match.ts:21-28`, `storage.ts:9-15`).
- No linter, formatter, coverage tool or browser test. No TODO, FIXME or suppressed checks were found.

### Language Findings

#### Text a person sees or hears

| Place | Lines | What |
|---|---|---|
| `index.html` | 2, 12, 16 | `lang="en"`, title "Bingo Cards", `noscript` text. No description meta |
| `src/App.tsx` | 25, 77, 90-91, 98, 107-109, 130-132, 141 | Confirm titles, messages, button labels, page heading |
| `src/components/CardEditor.tsx` | 36-42, 58-60, 106, 140, 143, 156-157, 165, 180, 200, 205, 214, 217 | Square problems, check message, "Free", headings, label, hint, buttons |
| `src/components/CardScanner.tsx` | 18-35, 124, 129, 137, 157, 167, 177 | Six problems, two progress texts, heading, hint, video label, buttons |
| `src/components/CardGrid.tsx` | 34, 37, 38, 44 | Hidden "Free", " marked", " winning"; table label |
| `src/components/CardList.tsx` | 27, 35, 40, 43, 56-57, 63, 68, 72, 77 | Heading, buttons, hints, card title, badge, two labels |
| `src/components/ConfirmDialog.tsx` | 45 | "Cancel" |
| `src/components/MatchPanel.tsx` | 21-22, 44, 55, 61, 68, 71, 78, 84, 109, 118, 122, 123, 129 | Winners, headings, buttons, field label, hint, three labels |
| `src/components/RulePicker.tsx` | 22, 28, 34, 43-44, 97, 123, 129, 143, 163, 166 | Notes, option labels, heading, hint, square label, field label, buttons |
| `src/domain/card.ts` | 37 | Square name, "B row 1" |
| `src/domain/match.ts` | 33, 73, 75, 89, 93, 95, 124, 143, 165, 168, 170, 172, 178 | Refusal reasons |
| `src/domain/rules.ts` | 21-23, 31-36, 58, 65, 68, 77, 81, 83 | Rule names, shape names, rule problems |
| `src/storage/storage.ts` | 98-99, 109-110, 141-142 | Three load and save problems |

- `aria-label`: `CardEditor.tsx:119`, `CardScanner.tsx:137`, `CardGrid.tsx:44`, `CardList.tsx:63,72`, `MatchPanel.tsx:68,123,129`, `RulePicker.tsx:129`.
- `title`: `CardEditor.tsx:124`. There is no `placeholder` and no `alt`.
- Not for the person: `console.error` texts and thrown errors (`main.tsx:8`, `storage.ts:94,137`, `camera.ts:30,35,56,68`, `reader.ts:48,52,85,118`, `CardScanner.tsx:109`, `card.ts:61`, `result.ts:30`), and build errors in `vite.config.ts:22,71`.
- `src/scan/` returns codes, not text. `CardScanner.tsx:18-35` turns them into sentences.

#### Assembled text, plurals and formats

- Plurals: "1 hit" / "6 hits" (`rules.ts:83`), "1 yellow square" / "2 yellow squares" (`CardEditor.tsx:59`), "Card 2 wins" / "Cards 2 and 3 win" (`MatchPanel.tsx:21-22`).
- List of winners: `Intl.ListFormat('en')` (`MatchPanel.tsx:22`). It is the only locale-aware call.
- Sentence inside a sentence: `CardEditor.tsx:59-60`. Two messages joined with a space: `App.tsx:105-108`.
- Colon added in markup: `MatchPanel.tsx:61`, `CardEditor.tsx:200,205`. French normally puts a space before a colon.
- Joined with ", ": `CardEditor.tsx:53`.
- Words added after a number with a leading space: `CardGrid.tsx:37-38`, `CardList.tsx:56-57`.
- Numbers are always plain digits, even 999999. No dates, times or decimals are shown.

#### Saved or compared, versus only shown

- Saved: rule `kind`, `shape` codes, square positions and numbers (`types.ts:10-31`). No label, letter or message is saved.
- Compared in logic: codes only, with one exception. `CardEditor.tsx:47-54` groups wrong squares by their shown text and uses that text as the React key (`:204`).
- Fixed when the file loads, so they would not follow a language change: `App.tsx:25`, `CardScanner.tsx:18-35`, `RulePicker.tsx:18-45`, `match.ts:33`, `rules.ts:20-37`.
- Kept as finished text in React state: `App.tsx:28,30,32`, `CardEditor.tsx:68`, `MatchPanel.tsx:28`, `RulePicker.tsx:61`. A message on screen would stay in the old language after a change.

#### Saved data

- Keys: `bingo-cards:v1` (`storage.ts:6`), and copies of unreadable data under `bingo-cards:v1:unreadable`, then `:2`, `:3` and so on (`storage.ts:7,115-124`).
- Format: JSON of `AppState`: `cards`, `nextCardId`, `rule`, `drawn`. The `v1` is only in the key.
- Validation: `readState` (`storage.ts:66-86`) checks every part. One wrong part rejects everything and the app starts empty. Unknown extra fields are dropped, and lost at the next save.
- `src/storage/storage.ts` is the only place in the app code that touches `localStorage`. Nothing reads the browser's language.
- Adding a language field to `AppState` would touch `types.ts`, `createInitialState` (`match.ts:35-37`), `readState`, and tests that compare the whole state. Data saved today has no such field, so it must stay readable (`storage.test.ts:116-137` guards this).
- A separate key would leave the saved cards format alone, and would survive unreadable card data.

#### Tests that assert on English text

About 53 assertions in 36 of the 105 test definitions.

| Test file | Assertions on English | Test definitions with them |
|---|---|---|
| `src/App.test.tsx` | 25, plus the `/^Card \d/` query at line 48 | 16 of 19 |
| `src/components/CardEditor.test.tsx` | 7, plus the "Card number" query at line 90 | 6 of 9 |
| `src/components/CardScanner.test.tsx` | 6 | 4 of 7 |
| `src/domain/match.test.ts` | 8 | 5 of 26 |
| `src/domain/rules.test.ts` | 4 | 2 of 9 |
| `src/storage/storage.test.ts` | 3 | 3 of 8 |

Clicks and most lookups use `data-testid`, which does not depend on the language.

#### Tight places at 360 px

Widths are worked out from `src/styles.css`, not measured.

- Card tile buttons "Edit" and "Delete" (`styles.css:260-282`, `CardList.tsx:60-79`): two tiles side by side leave about 57 px of text per button. This is the tightest place.
- Panel headers (`styles.css:89-98`): the button never shrinks or wraps, so a long label squeezes the heading. `h2` has no `overflow-wrap`.
- Drawn number row (`styles.css:206-211`): a longer "Enter" makes the field narrower.
- "Free" in the editor grid (`styles.css:341-370`): about 57 px.
- Two-button rows (`styles.css:161-165`): about 122 px of text each in a panel, 114 px in the dialog. Labels wrap between words.

#### B-I-N-G-O and the reader

- The letters are defined once, in `COLUMN_RANGES` (`card.ts:12-18`). They are shown as column headings (`CardGrid.tsx:47-51`, `CardEditor.tsx:183-190`) and inside square names and range errors (`card.ts:37`, `CardEditor.tsx:42`). The checks use positions and `min`/`max`, not the letters.
- The word BINGO is shown at `CardList.tsx:57` and `MatchPanel.tsx:78`, and is inside `App.tsx:25`.
- Confirmed: the reader reads digits only. `reader.ts:75` loads `eng`, `reader.ts:89` allows only `0123456789`, and `result.ts:34` removes anything else. The letters are kept out of the camera frame (`CardScanner.tsx:129`). The app's language does not need other reader data.

## Handoff Summary

- **Intent-relevant finding**: English text is spread over 12 source files and `index.html`. Text built in `match.ts`, `rules.ts`, `card.ts` and `storage.ts` reaches the screen as finished sentences, so translating only the components is not enough.
- **Risks / follow-up**:
  - Saved cards must stay readable: `readState` rejects everything when one part is wrong.
  - `CardEditor.tsx:47-54` groups by shown text; two problems with the same translation would be merged.
  - Labels fixed at load time and messages kept in state do not follow a language change by themselves.
  - `index.html` `lang` and title are static, and the `noscript` text cannot be translated by script.
  - The card tile buttons have the least room for longer words.
