# Developer Scan: bingo

Focused scan for "add analytics so I can check visits", at commit 98320a6. The code was read, not run. "Card scan", "card number" and "v1" below are the earlier pieces of work `261229-camera-card-scan`, `261229-edit-card-number` and `261229-bingo-cards`; their requirement lines are in `inception/requirements-analysis/requirements.md`.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `src/` (except the fixture data)
  - `package.json`
  - `index.html`
  - `vite.config.ts`
  - `.github/workflows/deploy.yml`
  - `README.md`
- **Skimmed only**:
  - `src/scan/fixtures/cards.json` and the four `.pgm.gz` pictures (noted, not opened)
  - `package-lock.json`, `tsconfig.json` (not opened; unchanged since the last scan)
  - Earlier requirements: only the privacy, network and storage lines
  - The two check scripts named in the brief, outside the app's code
- **Left out**: `node_modules/`, `dist/`, `.claude/`, the rest of `aidlc/`

### Packages Found

- `bingo-cards` - single npm package, private - TypeScript - static single-page app

### Build System

- **Type**: npm scripts, Vite, TypeScript
- **Config Files**: `package.json`, `vite.config.ts`, `tsconfig.json`
- **Build Dependencies**: none between packages; `vite.config.ts` reads files of the installed Tesseract.js packages

### APIs Discovered

- No endpoints offered, no outside service called.
- The only requests the code makes itself are for `ocr/` files on the app's own site, on the first scan (`src/scan/reader.ts:28-31`, `src/components/CardScanner.tsx:68`).

### What Loading the Page Does

| Question | Finding | Evidence |
|---|---|---|
| Entry | One HTML page loads one module script, which mounts `App` once | `index.html:15-17`, `src/main.tsx:6-15` |
| Requests on opening | The page, its script and its stylesheet, all from the app's site. The icon is inline | `index.html:8-11`, `src/main.tsx:4`, `vite.config.ts:80-86` |
| Policies | No Content Security Policy and no referrer policy, so nothing blocks another site and the browser's default referrer applies | `index.html:4-7` |
| Tracking, cookies | None. No `fetch`, `sendBeacon`, `document.cookie`, `sessionStorage` or IndexedDB in app code | Search of `src/` |
| Service worker, manifest | None | Same search; `index.html` |
| Screens | One page and one address. Three screens (`match`, `editor`, `rules`) and the scanner are React state; the address and the title never change | `src/App.tsx:21`, `:31`, `src/components/CardEditor.tsx:69` |
| Storage | `localStorage` only: `bingo-cards:v1`, and `bingo-cards:v1:unreadable` (with a number for more copies) | `src/storage/storage.ts:6-7`, `:115-124` |

So a page load is the only thing that corresponds to a visit today. Moving between screens leaves no trace in the address or history.

### Privacy Promises

| Where | Promise | Effect on counting visits |
|---|---|---|
| `README.md:7` | No account to create | None for the people who use the app |
| `README.md:57` | Cards and match are saved only in the browser used | Holds if no card or match data is sent |
| `README.md:58` | The picture is read on the phone | Holds |
| v1 `requirements.md:54` (NFR4) | Card and match data is sent to no server | Holds under the same condition |
| Card scan `:34` (NFR5) | The picture is never sent or stored | Holds |
| Card scan `:35` (NFR6) | Reading software comes from the app's own site, only on the first scan | Holds; it is about the reading software only |
| Card scan `:42` | Static site with no server, account or running cost | A counting service can bring an account, a server or a cost |
| Card number `:37` | No server, account or new dependency; everything stays in the phone's browser | Direct conflict with sending anything, even a bare visit. Written as a constraint of that piece of work |
| `vite.config.ts:83-84` (comment) | The app asks for nothing by itself except reading files | Becomes untrue; also the stated reason for `modulePreload: false` |

No screen has text about privacy or visits, and there is no about page or footer. The storage message mentions cookies only as a browser setting to check (`src/storage/storage.ts:97-99`).

### Tests and Checks

| Check | What it demands | Effect of counting visits |
|---|---|---|
| `scan-check.mjs:287-290` ("only downloads from the app's own site") | Every http(s) or websocket request is a GET to the app's own address | Fails on any request to another site, and on any non-GET request even to the app's own |
| `scan-check.mjs:285` ("only the cards are stored") | `localStorage` holds only `bingo-cards:v1`; no IndexedDB, no Cache Storage | Fails if a counter stores something there. Cookies and `sessionStorage` are not checked |
| `scan-check.mjs:245` | No `ocr/` request on opening | Unaffected; it only prints the number of requests |
| `card-number-check.mjs` | No request check at all: it never watches the network. It checks for page errors (`:228`) | Fails only if a counter throws an uncaught error. It does not assert that requests stay on the app's own site |
| `npm test` (11 files) | No test watches the network, and none loads `index.html` or `src/main.tsx` | Nothing fails by itself. Code inside `App` would run in every `App.test.tsx` test |
| `deploy.yml:48-53` | The published page contains `id="root"` | Unaffected. `curl` runs no scripts |

Neither script is run by `npm test` or the workflow. `browser-check.mjs` of v1 also exists and was outside this scan, so its checks are unknown.

### Live Site Against Other Runs

| Run | Address | Built mode |
|---|---|---|
| Live site | The `github.io` address in `README.md:5`, under `/bingo/` | Production |
| `npm run dev` | `localhost`, or a local network address on a phone | Development |
| `npm run preview` | `localhost` | Production |
| Check scripts on `dist/` | `127.0.0.1`, random port, also under `/bingo/` | Production |
| Check scripts given a live address | The live site itself, in headless Chrome (`scan-check.mjs:20`, `:57`; `card-number-check.mjs:16`, `:35`) | Production |
| `npm test` | jsdom, no page load | Test |

Consequences: a production build is not proof of the live site, because preview and the check scripts use one; the host name does tell them apart. Check scripts aimed at the live site look like real visits. In development, `StrictMode` runs effects twice (`src/main.tsx:12`).

### Carrying Public Configuration

- Nothing exists yet: no `import.meta.env`, no `.env` file, no `loadEnv`, and no `env` on the build step (`deploy.yml:30`).
- By Vite's defaults, a `VITE_*` variable present at build time is written into the script (`import.meta.env.VITE_X`) or the page (`%VITE_X%` in `index.html`). It is then public.
- The only place for it in the workflow is the `npm run build` step; the tests run before it, in the same job.
- `.gitignore` does not ignore `.env` files.
- `base: './'` (`vite.config.ts:80`) makes built asset paths relative, so the code does not know that the site lives under `/bingo/`.

### Changes Since the Store Was Built (bd59978..98320a6)

- Card IDs are now "Card number" in the editor: typed or suggested, 1 to 999999, unique (`src/components/CardEditor.tsx:142-154`, `src/domain/match.ts:71-138`).
- `nextCardId` is a suggestion; a deleted number can be typed again (`src/domain/types.ts:23-27`).
- A change of only the number keeps a finished match (`src/domain/match.ts:137`, `src/App.tsx:76`).
- `README.md` was added: a guide for people who use the app.
- Entry page, build settings, workflow, packages and saved format did not change.

### Frameworks & Libraries

- Unchanged; see `technology-stack.md` in the code knowledge base.

### Test Coverage

- **Test Directories**: beside the code in `src/`; 11 files, 1,576 lines
- **Test Frameworks**: Vitest, jsdom, Testing Library
- **Coverage Config**: absent

### Code Quality Indicators

- **Linting**: none; TypeScript strict mode only
- **CI/CD**: `.github/workflows/deploy.yml`
- **Documentation**: README for people who use the app; nothing on running, testing, building or publishing it

### Technical Debt Signals

- After a card numbered 999999, the next suggestion is 1000000, which the app itself refuses (`src/domain/match.ts:111`, `:72`; `src/App.tsx:178`).
- No license file.
- No error or usage reporting of any kind.

## Handoff Summary

- **Intent-relevant finding**: the app contacts no other site and records nothing about visits (`index.html`, `src/`, `vite.config.ts:83-85`). It is one page at one address, so a visit is a page load.
- **Risks / follow-up**:
  - Sending a visit anywhere breaks the own-site check in `scan-check.mjs:287-290` and goes against the card number constraint "everything stays in the phone's browser"; the person should agree to change both on purpose.
  - Card, match and picture data must stay out of anything sent.
  - Local runs and check scripts must not count, and a production build alone does not identify the live site.
  - `card-number-check.mjs` does not check requests, although the brief expected it to.
