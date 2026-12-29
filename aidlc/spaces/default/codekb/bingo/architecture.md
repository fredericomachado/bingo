# Architecture

## Architecture Analysis

### System Overview

A static single-page React app. All logic runs in the browser, including the reading of scanned cards. All data stays in that browser's `localStorage`, and the built files are served by GitHub Pages. There is no backend.

### Architectural Style

Client-only monolith in four parts, with dependencies pointing one way:

- **UI**: `App` owns all shared state and passes data and callbacks down; screens keep only their own form state.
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

Text fallback: `main.tsx` renders `App`. `App` renders `MatchPanel`, `CardList` (which renders `CardGrid`), `CardEditor` (which opens `CardScanner`), `RulePicker` and `ConfirmDialog`. `CardScanner` uses the card reading modules, which use the card functions and load the `ocr/` files. `App` calls the match functions and storage. Match uses the card and win-rule functions; win rules use the card functions; storage uses all three and `localStorage`. `CardGrid`, `CardScanner`, `MatchPanel` and `RulePicker` also read constants and helpers from the domain (left out of the diagram).

### Data Flow

1. On start, `loadState` reads and checks the saved text, or gives an empty state plus a problem message.
2. An action in a screen calls a callback in `App`, which calls a domain function.
3. The domain function returns a new state, or a refusal with a reason (and the wrong squares, for a card).
4. `App.commit` puts an accepted state in React and saves it at once. A failed save shows a message and the app carries on in memory.
5. Winners and match status are worked out on every render; they are never stored.

A scan only fills the editor. Its numbers take the same path as typed ones, so they are checked and saved in the same way.

### Data Model

`AppState` in `src/domain/types.ts`:

| Field | Type | Notes |
|---|---|---|
| `cards` | `Card[]` | `Card` is `{ id, numbers }`, with 25 entries in `numbers` and `null` at index 12 |
| `nextCardId` | `number` | Only grows; always higher than every card's `id` |
| `rule` | `WinRule` | Union on `kind` |
| `drawn` | `number[]` | In the order entered |

The state is saved as one JSON text under the key `bingo-cards:v1`. A `Card` has no field for a name, a photo, a source, or how sure a number is, and there is no saved draft or incomplete card. `readCard` and `editCard` build a card from `id` and `numbers` only, so an extra field would be dropped unless both change.

### Navigation

There is no router. `App` holds a `View` value: `match`, `editor` (with a card, or `null` for a new one) or `rules` (`src/App.tsx:21`). The scanner is not a `View`: `CardEditor` shows it in its own place and keeps the entries meanwhile. The browser's Back button does not move between screens. `ConfirmDialog` lies over the current screen, which becomes `inert`.

### Hosting and Delivery

- Published to GitHub Pages by `.github/workflows/deploy.yml`; the pipeline is described in [code-quality-assessment.md](code-quality-assessment.md).
- `base: './'` makes built asset paths relative, so the app works from a sub-folder such as a project page (`vite.config.ts:79-80`).
- **Reading files**: the build publishes the Tesseract.js worker, engine and trained data under `ocr/`, from the installed packages (`vite.config.ts:7-76`).
- **HTTPS**: needed for the camera, except on `localhost`. The repo does not configure it. GitHub Pages serves its own `github.io` addresses over HTTPS; the live address was not opened in this scan. The dev server has no HTTPS setup, so a phone opening it over the local network cannot scan; the app then says so and offers typing.
- **Content Security Policy**: none in `index.html`, and the repo has no header configuration.
- **Offline**: no service worker or web manifest. A page already open keeps working without a network, except for scanning when the reading files are not in the browser's cache.

### Key Design Decisions

| Decision | Implication |
|---|---|
| Pure domain functions returning accept/refuse results | Rules are testable without a browser, and every entry path gets the same checks |
| One JSON document, fully checked on load | Simple and safe, but one invalid card makes the whole document unreadable (it is kept and copied, not deleted) |
| State held in `App`, no state library or router | Little code; new screens are added to the `View` union |
| Pictures are read on the phone, with files from the app's own site | No picture or card data leaves the phone; the first scan needs a download |
| The person checks a scan before saving | A misread number is not saved without a look at it; no separate storage for scans |

### Improvement Opportunities

- Unsaved editor entries are lost on reload, and on Cancel without a warning.
- There is no error boundary around the screens.
- The app cannot be started offline.

## Interaction Diagrams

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
    Person->>Editor: Type, change or scan squares, tap Save card
    Editor->>Card: parseWholeNumber for each square
    Editor->>App: onSave(numbers)
    App->>Match: addCard or editCard
    Match->>Card: checkCard(numbers)
    alt A square is wrong
        Match-->>App: Refusal with wrong squares
        App-->>Editor: Refusal
        Editor-->>Person: Mark squares and list problems
    else All squares are right
        Match-->>App: New state
        opt Match is finished and the card changed
            App-->>Person: Ask before clearing the BINGO
        end
        App->>Store: saveState(new state)
        App-->>Person: Match screen, focus on the card or Add button
    end
```

Text fallback: Add or Edit opens the editor, empty or filled from the saved card. Save turns the text into numbers and passes them through `App` to `addCard` or `editCard`, which run `checkCard`. Wrong squares come back to the editor, are marked and listed, and nothing is saved. Otherwise, after a confirmation if a finished match would be cleared, the state is saved and the match screen returns. The card's ID is not part of what the editor sends.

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
        Reading-->>Scanner: Problem
        Scanner-->>Person: Message, Try again or Type the numbers
    else Numbers were read
        Reading-->>Scanner: Text and confidence for each square
        Scanner->>Reading: buildScanResult
        Scanner->>Editor: onRead(entries, unsure)
        Editor-->>Person: All squares filled in, unsure ones yellow
    end
```

Text fallback: "Scan card" opens the scanner in place of the form. It opens the camera and starts loading the reading software. The picture is cut into 25 squares and read. A problem shows a message, with the choice to try again or type. Otherwise the numbers replace every entry in the editor, and unsure squares are marked. Nothing is saved until "Save card".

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
