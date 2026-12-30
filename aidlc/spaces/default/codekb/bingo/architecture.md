# Architecture

## Architecture Analysis

### System Overview

A static single-page React app. All logic runs in the browser, including the reading of scanned cards. All data stays in that browser's `localStorage`, and the built files are served by GitHub Pages. There is no backend.

### Architectural Style

Client-only monolith in four parts, with dependencies pointing one way:

- **UI**: `App` owns all shared state and passes data and callbacks down; screens keep only their own form state. There is no React context.
- **Domain**: pure functions over an immutable `AppState`; no browser access.
- **Card reading** (`src/scan/`): camera, picture preparation and text recognition. Used only by `CardScanner`.
- **Storage**: the only module that touches `localStorage`; it checks what it reads with the domain's own rules.

### Component Relationships

```mermaid
flowchart TD
    Main["main.tsx"] --> App["App"]
    App --> MatchPanel["MatchPanel"]
    App --> CardList["CardList"]
    App --> CardEditor["CardEditor"]
    App --> RulePicker["RulePicker"]
    App --> ConfirmDialog["ConfirmDialog"]
    CardList --> CardGrid["CardGrid"]
    CardEditor --> CardScanner["CardScanner"]
    CardScanner --> Reading["Card Reading"]
    Reading --> CardRules["Card Domain"]
    Reading --> Ocr[("ocr/ files on the app's site")]
    App --> Match["Match Domain"]
    CardEditor --> CardRules
    Match --> CardRules
    Match --> Rules["Win Rules Domain"]
    Rules --> CardRules
    App --> Storage["Storage"]
    Storage --> Match
    Storage --> CardRules
    Storage --> Rules
    Storage --> Local[("localStorage")]
```

Text fallback: `main.tsx` renders `App`. `App` renders `MatchPanel`, `CardList` (which renders `CardGrid`), `CardEditor` (which opens `CardScanner`), `RulePicker` and `ConfirmDialog`. `CardScanner` uses the card reading modules, which use the card functions and load the `ocr/` files. `App` calls the match functions and storage. Match uses the card and win-rule functions; win rules use the card functions; storage uses all three and `localStorage`. `CardGrid`, `CardScanner`, `MatchPanel` and `RulePicker` also read constants, names and helpers from the domain (left out of the diagram).

### What Loading the Page Does

1. The browser gets one HTML page, one module script and one stylesheet, all from the app's own site. The icon is inline (`index.html:8-17`).
2. `src/main.tsx` mounts `App`, which reads the saved state. Nothing is written until the person changes something.
3. No other request is made until a card is scanned. `modulePreload: false` is set to keep it that way, and the comment there says so (`vite.config.ts:83-85`).

There is no tracking, cookie, call to another site, Content Security Policy, referrer policy, service worker or web manifest. With no policy in place, the page would not block a request to another site, and the browser's default referrer rule applies.

### Data Flow

1. On start, `loadState` reads and checks the saved text, or gives an empty state plus a problem message.
2. An action in a screen calls a callback in `App`, which calls a domain function.
3. The domain function returns a new state, or a refusal with a reason (and, for a card, the wrong squares and what is wrong with its number).
4. `App.commit` puts an accepted state in React and saves it at once. A failed save shows a message and the app carries on in memory.
5. Winners and match status are worked out on every render; they are never stored.

A scan only fills the editor. Its numbers take the same path as typed ones, so they are checked and saved in the same way.

### Text Flow

All text is English and reaches the screen in four ways:

- written in the components and `index.html`;
- built in the domain: rule names, square names and refusal reasons;
- built in Storage: load and save problems. The load problem is made before the first screen shows (`App.tsx:28`);
- turned from codes into sentences: Card Reading returns codes, and `CardScanner` holds the sentences.

Nothing chooses, detects or saves a language. The full list of texts is in [code-structure.md](code-structure.md#visible-text).

### Data Model

`AppState` in `src/domain/types.ts`:

| Field | Type | Notes |
|---|---|---|
| `cards` | `Card[]` | `Card` is `{ id, numbers }`, with 25 entries in `numbers` and `null` at index 12. `id` is the card number people see and can change |
| `nextCardId` | `number` | The suggestion for the next card. Only grows; always higher than every card's `id` |
| `rule` | `WinRule` | Union on `kind` |
| `drawn` | `number[]` | In the order entered |

The state is saved as one JSON text. The keys, the checks and what a saved language would touch are in [api-documentation.md](api-documentation.md#saved-data). The app stores nothing else. No label or message is saved. A `Card` has no field for a name, a photo, a source, or how sure a number is, and there is no saved draft or incomplete card. `readCard` and `checkEntries` build a card from `id` and `numbers` only, so an extra field would be dropped unless both change.

Browsers keep `localStorage` per host name, not per folder, so any other site published under the same `github.io` host name shares it.

### Navigation

One page at one address; there is no router. `App` holds a `View` value: `match`, `editor` (with a card, or `null` for a new one) or `rules` (`src/App.tsx:21`). The scanner is not a `View`: `CardEditor` shows it in its own place and keeps the entries meanwhile. The address, the page title and the browser history do not change between screens, so the Back button does not move between them and a page load is the only event that looks like a visit. `ConfirmDialog` lies over the current screen, which becomes `inert`.

The header holds only the app's name and is on every screen (`src/App.tsx:140-142`).

### Hosting and Delivery

- Published to GitHub Pages by `.github/workflows/deploy.yml`, at the address in `README.md:5`, in the folder `/bingo/`. The pipeline is described in [code-quality-assessment.md](code-quality-assessment.md#cicd).
- `base: './'` makes built asset paths relative, so the app works from any folder and does not know its own address (`vite.config.ts:79-80`).
- **Reading files**: the build publishes the Tesseract.js worker, engine and trained data under `ocr/`, from the installed packages (`vite.config.ts:7-76`).
- **HTTPS**: needed for the camera, except on `localhost`. The repo does not configure it. GitHub Pages serves its own `github.io` addresses over HTTPS; the live address was not opened in this scan. The dev server has no HTTPS setup, so a phone opening it over the local network cannot scan; the app then says so and offers typing.
- **Offline**: a page already open keeps working without a network, except for scanning when the reading files are not in the browser's cache.

### Where the App Runs

| Run | Address | Mode |
|---|---|---|
| Live site | The address in `README.md:5` | Production |
| `npm run dev` | `localhost`, or a local network address | Development; `StrictMode` runs effects twice |
| `npm run preview` | `localhost` | Production |
| Earlier check scripts on `dist/` | `127.0.0.1`, under `/bingo/` | Production |
| The same scripts given an address | The live site, in headless Chrome | Production |
| `npm test` | jsdom; renders components without `index.html` or `main.tsx` | Test |

A production build therefore does not mean the live site; the host name tells them apart.

### Build-time Configuration

None today: no `import.meta.env`, `.env` file or `env` on the workflow's build step. Vite's default is available: a `VITE_*` variable present during `npm run build` (`deploy.yml:30`) is written into the published files, where anyone can read it. It suits public values only. `.gitignore` does not cover `.env` files.

### Key Design Decisions

| Decision | Implication |
|---|---|
| Pure domain functions returning accept/refuse results | Rules are testable without a browser, and every entry path gets the same checks |
| One JSON document, fully checked on load | Simple and safe, but one invalid card makes the whole document unreadable (it is kept and copied, not deleted) |
| State held in `App`, no state library or router | Little code; new screens are added to the `View` union |
| Everything comes from the app's own site | No picture, card or visit data leaves the phone; the first scan needs a download |
| The person checks a scan before saving | A misread number is not saved without a look at it; no separate storage for scans |

### Improvement Opportunities

- Unsaved editor entries are lost on reload, and on Cancel without a warning.
- There is no error boundary around the screens.
- The app cannot be started offline.
- The owner cannot tell whether the app is used or fails.
- Domain and Storage could return codes with values, as Card Reading does, so that wording lives in one place. The alternative is to pass a language to each function that builds text; it changes less, but every such call then needs a language.

## Interaction Diagrams

### Open the app

```mermaid
sequenceDiagram
    actor Person
    participant Browser
    participant Site as GitHub Pages
    participant App
    participant Store as Storage
    Person->>Browser: Open the address
    Browser->>Site: Get page, script and stylesheet
    Site-->>Browser: Files
    Browser->>App: main.tsx mounts App
    App->>Store: loadState
    Store-->>App: Saved or empty state
    App-->>Person: Match screen
```

Text fallback: the browser gets the page, script and stylesheet from GitHub Pages, `main.tsx` mounts `App`, `App` reads the saved state, and the match screen shows. No other site is contacted and nothing is recorded about the visit.

### Add or edit a card

```mermaid
sequenceDiagram
    actor Person
    participant List as CardList
    participant App
    participant Editor as CardEditor
    participant Match as Match Domain
    participant Card as Card Domain
    participant Store as Storage
    Person->>List: Tap Add card or Edit
    List->>App: onAdd or onEdit(card)
    App->>Editor: Show editor with card or null
    Person->>Editor: Change card number and squares, tap Save card
    Editor->>Card: parseWholeNumber for each entry
    Editor->>App: onSave(numbers, newId)
    App->>Match: addCard or editCard
    Match->>Match: Check the card number
    Match->>Card: checkCard(numbers)
    alt The card number or a square is wrong
        Match-->>App: Refusal with every problem
        App-->>Editor: Refusal
        Editor-->>Person: Mark the fields and list problems
    else Everything is right
        Match-->>App: New state
        opt Match is finished and the change clears it
            App-->>Person: Ask before clearing the BINGO
        end
        App->>Store: saveState(new state)
        App-->>Person: Match screen, focus on the card or Add button
    end
```

Text fallback: Add or Edit opens the editor, empty with a suggested card number, or filled from the saved card. Save turns the text into numbers and passes them, with the card number, through `App` to `addCard` or `editCard`, which check the card number and run `checkCard`. Problems come back to the editor together, are marked and listed, and nothing is saved. Otherwise, after a confirmation if a finished match would be cleared, the state is saved and the match screen returns. Changing only the card number clears nothing, so nothing is asked.

### Scan a card

```mermaid
sequenceDiagram
    actor Person
    participant Editor as CardEditor
    participant Scanner as CardScanner
    participant Reading as Card Reading
    Person->>Editor: Tap Scan card
    Editor->>Scanner: Show scanner
    Scanner->>Reading: openCamera, then openReader
    Person->>Scanner: Fit the squares in the frame, tap Take picture
    Scanner->>Reading: takePicture, splitSquares, read
    alt Camera, download or reading fails
        Reading-->>Scanner: Problem code
        Scanner-->>Person: Message, Try again or Type the numbers
    else Numbers were read
        Reading-->>Scanner: Text and confidence for each square
        Scanner->>Reading: buildScanResult
        Scanner->>Editor: onRead(entries, unsure)
        Editor-->>Person: All squares filled in, unsure ones yellow
    end
```

Text fallback: "Scan card" opens the scanner in place of the form. It opens the camera and starts loading the reading software. The picture is cut into 25 squares and read. A problem shows a message, with the choice to try again or type. Otherwise the numbers replace every entry in the editor except the card number, and unsure squares are marked. Nothing is saved until "Save card".

### Enter a drawn number

```mermaid
sequenceDiagram
    actor Person
    participant Panel as MatchPanel
    participant App
    participant Match as Match Domain
    participant Store as Storage
    Person->>Panel: Type a number, tap Enter
    Panel->>App: onEnter(number)
    App->>Match: enterNumber(state, number)
    alt Refused
        Match-->>App: Reason
        App-->>Panel: Show the reason
    else Accepted
        Match-->>App: New state
        App->>Store: saveState(new state)
        App->>Match: findWinners(state)
        App-->>Person: Marked squares, and BINGO with the winning cards
    end
```

Text fallback: `MatchPanel` passes the number to `App`, which calls `enterNumber`. A refusal shows its reason. An accepted number is saved, winners are worked out again, and winning cards are announced and listed first.
