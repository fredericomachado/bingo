## Developer Code Scan Results

Focused scan at commit bd599785d43cdcaf7cf2eb9dbf355d197085718b. The code was read, not run.

### Scan Coverage
- **Analyzed deeply**:
  - `src/` (all TypeScript, TSX and CSS files, tests, and `src/scan/fixtures/make-fixtures.mjs`)
  - `package.json`
  - `index.html`
  - `vite.config.ts`
  - `.github/workflows/deploy.yml`
- **Skimmed only**:
  - `src/scan/fixtures/cards.json` and the four `*.pgm.gz` pictures (generated test data; listed, not opened)
  - `package-lock.json` (resolved versions of direct dependencies only)
  - `tsconfig.json`, and the project's own lines in `.gitignore`
- **Left out**:
  - `node_modules/`, `dist/`
  - AI-DLC's own install and workspace

### Packages Found
- `bingo-cards` 1.0.0 (private) — single npm package, web app — TypeScript/React — follow several paper bingo cards on a phone

| Area | Role |
|---|---|
| `src/App.tsx` | State, screens, confirmations, saving |
| `src/components/` | Seven UI components; `CardScanner` is new since the stored scan, `CardEditor` changed |
| `src/domain/` | Card, match and win rules; pure functions |
| `src/scan/` | New: camera, picture preparation, text recognition, scan result |
| `src/storage/` | `localStorage` load, check, save |

### Build System
- **Type**: npm scripts with Vite; Node.js 22.12 or later (`package.json` `engines`)
- **Config Files**: `package.json`, `vite.config.ts`, `tsconfig.json`
- **Scripts**: `npm run dev`, `npm run typecheck`, `npm run build` (type check, then bundle to `dist/`), `npm run preview`, `npm test`
- **Build Dependencies**: a plugin in `vite.config.ts` copies the text-recognition worker, engine and trained data from the installed packages to `ocr/` in the build, and serves the same files in development. The build fails if they are missing.

### APIs Discovered
- No HTTP endpoints. The app fetches only its own `ocr/` files, on the first scan.
- Internal: `src/domain/card.ts`, `match.ts`, `rules.ts`, `src/storage/storage.ts`, and in `src/scan/`: `openCamera`, `openReader`, `splitSquares`, `cleanSquare`, `buildScanResult`
- Browser: `localStorage`, `getUserMedia`, canvas 2D, Web Worker (through Tesseract.js)

### Frameworks & Libraries
- React, React DOM — 19.3.1 — UI
- tesseract.js — 7.0.0 — reads digits in the browser
- @tesseract.js-data/eng — 1.0.0 — trained data
- Vite — 8.4.6; TypeScript — 7.1.2; Vitest — 5.1.2; jsdom — 28.1.0; Testing Library — see `package-lock.json`

### Test Coverage
- **Test Directories**: beside the code in `src/`; 11 test files
- **Test Frameworks**: Vitest, jsdom, Testing Library. `src/scan/reader.test.ts` runs the real recognition engine in Node on four generated card pictures.
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none; TypeScript strict mode is the only static check
- **CI/CD**: `.github/workflows/deploy.yml` — push to `main` or manual: `npm ci`, test, build, publish to GitHub Pages, check that the page opens
- **Documentation**: no README anywhere in the project, and no license file. Doc comments are short and useful.

### "Card number": what exists today

The request can mean two things. Both are reported; neither is chosen here.

**Reading A: the numbers in a card's squares. Editing exists.**
- Each card in the list has an "Edit" button (`src/components/CardList.tsx:61-69`). It opens `CardEditor` filled with the saved numbers (`src/components/CardEditor.tsx:60-62`).
- Each of the 24 squares is a text input (`src/components/CardEditor.tsx:108-125`). A scan can also replace all of them, for a new or a saved card (`:80-85`); scanned numbers stay editable before saving.
- Save goes through `editCard` (`src/domain/match.ts:71-89`), which applies `checkCard`: whole number, in the column's range, no repeats, none missing.
- Not possible: editing while a match is `playing` (the button is disabled and `editCard` refuses); editing the free centre; saving an incomplete or invalid card; editing directly in the card list, which is read-only (`src/components/CardGrid.tsx`).
- After a BINGO, a changed card is saved only after a confirmation, and starts a new match (`src/App.tsx:71-81`).

**Reading B: the number that identifies the card ("Card 3"). Editing does not exist.**
- It is `Card.id` (`src/domain/types.ts:6`), assigned from `nextCardId` in `addCard` (`src/domain/match.ts:67-68`). There is no name, label or printed serial number: `Card` has only `id` and `numbers`.
- It is shown in the list heading (`src/components/CardList.tsx:56`), the editor title (`src/components/CardEditor.tsx:135`), the BINGO message (`src/components/MatchPanel.tsx:19-23`), confirmation titles and accessible labels.
- No input for it exists. `onSave` passes only `numbers` (`src/components/CardEditor.tsx:24`), and `editCard` always writes the same ID back (`src/domain/match.ts:86`).
- The scanner does not read it: only the 25 squares in the frame are read.
- What depends on it:
  - `editCard`, `deleteCard` and `findWinners` find or report cards by ID.
  - Screen elements: React key, `card-{id}` element ID used to return focus, and test IDs.
  - Storage refuses all saved data if an ID is not a positive whole number, is repeated, or is not below `nextCardId` (`src/storage/storage.ts:26`, `:78-79`).
  - "Never reused" is a stated rule: a comment in `types.ts:23`, the delete confirmation text (`src/App.tsx:104`), and tests in `match.test.ts` (FR1.1, FR1.4).
- A new field on `Card` would be dropped today: `readCard` (`src/storage/storage.ts:32`) and `editCard` (`src/domain/match.ts:86`) rebuild the card from `id` and `numbers` only.

### Technical Debt Signals
- No README.
- Unsaved editor entries are lost on Cancel or reload — `src/components/CardEditor.tsx:60`, `:189`
- Red error marks stay until the next Save, even after the number is corrected — `src/components/CardEditor.tsx:87-95`
- No test saves an edited card through the whole app; `editCard` and the editor are tested separately — `src/App.test.tsx`
- No migration code for the saved format — `src/storage/storage.ts:66-86`
- No TODO, FIXME or HACK comments

## Handoff Summary
- **Intent-relevant finding**: The 24 numbers in a card can already be edited, except during a match (`src/components/CardEditor.tsx`, `src/domain/match.ts:71`). The card's own number (`Card.id`) cannot be edited anywhere. No README exists.
- **Risks / follow-up**:
  - Requirements must settle which "card number" is meant.
  - If it is the card's own number, storage's ID checks, the "never reused" rule and data already on phones are affected.
  - For the README: camera scanning needs HTTPS or `localhost`; the first scan downloads the reading files. The published address is not written in the repo's files. From the `origin` remote it would be `https://fredericomachado.github.io/bingo/`, which was not opened.
