# Code Generation Plan: Bingo Cards

## Summary

- Builds: a phone web app to add 5x5 bingo cards, choose how to win, enter drawn numbers and announce every winning card
- Touches: `src/`, `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts` (all new)
- Tests: about 28 unit and component tests, one per requirement, run with Vitest

## Technology

Approved by the person with the requirements: TypeScript, React with Vite, the browser's `localStorage`, and Vitest. The build is static files with relative paths, so any static host can serve it. There are no user stories in this plan, so steps map to requirement IDs.

## Design decisions

- **Rules are pure functions.** `src/domain/` has no React and no storage. Marks, winners and "match over" are worked out from the cards, the way to win and the drawn numbers, never stored, so removing a number (FR3.4) cannot leave old results behind.
- **After a BINGO.** Cards and the way to win are unlocked again (FR1.4, FR3.5). Because the finished match is worked out from them, adding, editing or deleting a card, or changing the way to win, first asks for confirmation and then starts a new match. The announced result is never silently changed.
- **Lines highlight only what won.** For lines and shapes, the winning squares are those of every completed line or the shape. For number of hits, they are all the marked numbers.
- **First ever match** starts with the horizontal line selected.
- **One stored value.** All data is saved under one `localStorage` key, `bingo-cards:v1`, after every change.

## Data model

| Element | Fields | Asked for by |
|---|---|---|
| `Card` | `id`, `numbers` (25 squares, row by row, `null` in the centre) | FR1.1, FR1.2 |
| `WinRule` | `kind`: `horizontal`, `vertical`, `diagonal`, `full`, `shape` (with `shape` name), `custom` (with `squares`), `hits` (with `count`) | FR2.1-FR2.6 |
| `AppState` | `cards`, `nextCardId`, `rule`, `drawn` (numbers in the order entered) | FR1.1, FR1.4, FR3.3, FR5.1, FR5.2, NFR2 |

`nextCardId` exists so that a deleted ID is never reused (FR1.4).

## Steps

- [x] **Step 1: Project structure.** Create `package.json` (scripts `dev`, `build` with type check, `preview`, `test`), `tsconfig.json` in strict mode, `vite.config.ts` with `base: './'`, `index.html` with a mobile viewport, and `src/main.tsx`. Install the latest stable `react`, `react-dom`, and for development `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`. (NFR1)
- [x] **Step 2: Test runner.** Install the latest stable `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`. Configure Vitest in `vite.config.ts` with `jsdom`, `src/test-setup.ts`, and only `src/**/*.test.{ts,tsx}`. Check that the command in `unit-test-instructions.md` starts.
- [x] **Step 3: Data model and card rules.** `src/domain/types.ts` and `src/domain/card.ts`: column ranges, and validation that returns the wrong squares with a reason (missing, not a whole number, out of range, repeated). (FR1.2, FR1.3)
- [x] **Step 4: Card tests.** `src/domain/card.test.ts`. (FR1.2, FR1.3)
- [x] **Step 5: Winning rules.** `src/domain/rules.ts`: squares for each line and shape, custom shape validation, hits from 1 to 24, free centre handling, and the winning squares of a card. (FR2.2-FR2.7, FR4.4)
- [x] **Step 6: Winning rule tests.** `src/domain/rules.test.ts`, including one square short of a win for each kind. (FR2.2-FR2.7, FR4.4)
- [x] **Step 7: Match logic.** `src/domain/match.ts`: add, edit and delete cards with sequential IDs, set the way to win, enter and remove a number, winners, match status, and new match. Refused actions return a reason and leave the state unchanged. (FR1.1, FR1.4, FR2.1, FR3.1-FR3.5, FR4.1-FR4.3, FR5.1, FR5.2)
- [x] **Step 8: Match tests.** `src/domain/match.test.ts`, including two winners on one number, a correction after BINGO, and 200 cards checked within 1 second. (same IDs as Step 7, NFR3)
- [x] **Step 9: Saving.** `src/storage/storage.ts`: load and save `AppState`, check the shape and values of loaded data, and report failures. Data that cannot be read is copied to `bingo-cards:v1:unreadable` before anything overwrites it, and the app says so. (NFR2, NFR4)
- [x] **Step 10: Saving tests.** `src/storage/storage.test.ts`: round trip, storage full or blocked, unreadable data. (NFR2)
- [x] **Step 11: Screens.** `src/App.tsx`, `src/styles.css` and `src/components/`: `MatchPanel.tsx` (number entry, drawn numbers with remove, BINGO announcement in an `aria-live` region, new match), `CardGrid.tsx`, `CardList.tsx` (all cards by ID, winners first), `CardEditor.tsx` (24 numeric inputs with B-I-N-G-O headings, wrong squares marked), `RulePicker.tsx` (all ways to win and the tap-to-draw grid), `ConfirmDialog.tsx`. Interactive elements get `data-testid`, a label and at least 44 px height; inputs use 16 px text or larger so iPhones do not zoom in. (FR1-FR5, NFR1)
- [x] **Step 12: Screen tests.** `src/App.test.tsx`: add a card, choose and draw a way to win, enter numbers to a BINGO with several winners, highlighted squares, new match keeps cards and the way to win, confirmation while a match is in progress, controls locked during a match, reload keeps everything, save failure is shown. (FR1.1, FR2.1, FR2.5, FR3.3, FR3.5, FR4.1, FR4.2, FR4.4, FR5.1-FR5.3, NFR2)
- [x] **Step 13: Production build.** Run the type check and `npm run build`, and fix anything they report.

## Notes for the build

- npm's shared cache on this machine has files owned by root, so a plain install fails. Install with `--cache node_modules/.npm-cache`, which keeps the cache inside the project. Do not use `sudo` and do not change `~/.npm`.
- `.gitignore`, `.gitattributes`, `.mcp.json`, `.claude/` and `aidlc/` stay as they are, except for ticking the boxes in this plan.
- The width and button size part of NFR1 needs a real browser. It is built here and checked in Build and Test.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:ce2f02ea46044b6608f869d46a335f95f0cb02f9f57ff69f9bb9eec3eaffe578",
  "contract_sha256": "sha256:84a5a3e61887c7d1c1b47e52b3e4f07013bf47372f8d52d0a6cb13a845efc046"
}
```
