# Code Quality Assessment

Based on reading the code. Tests and builds were not run.

## Summary

| Area | Rating | Evidence |
|---|---|---|
| Naming | Good | Domain words used consistently in code, UI and tests |
| Function size | Good | Domain functions are short; the longest units are component bodies |
| Error handling | Good | Refusals carry reasons; storage failures are logged and shown |
| Test presence | Good | Domain, storage and main UI flows are covered |
| Duplication | Good | Minor: the grid indexes are repeated in `rules.ts` and `CardGrid.tsx` |
| Dead code | Good | None found; the compiler rejects unused locals and parameters |
| Project documentation | Poor | No README |

## Tests

| File | Covers |
|---|---|
| `src/domain/card.test.ts` | Column ranges, missing, repeated and non-whole numbers, text parsing |
| `src/domain/match.test.ts` | IDs, lock, entering and removing numbers, winners, 200 cards within 1 second |
| `src/domain/rules.test.ts` | Every way to win, one square short of each |
| `src/storage/storage.test.ts` | Round trip, blocked or full storage, unreadable data |
| `src/App.test.tsx` | Full flows through the real app: cards, rules, match, saving |

- **Setup**: Vitest with jsdom; `src/test-setup.ts` clears `localStorage` before each test and unmounts after it. Vitest functions are imported, not global.
- **Style**: UI tests render the whole `App` and find elements by `data-testid`; components have no test files of their own. `cardNumbers()` in `src/test-helpers.ts` builds valid cards.
- **Browser API mocks**: only `vi.spyOn` on `Storage.prototype` and `console.error`, restored after each test. Nothing exists for a camera, files, images or workers. jsdom itself has no camera or worker support, and draws on a canvas only with the optional `canvas` package, which is not installed.
- **Naming**: titles start with requirement IDs (`FR1.3`, `NFR2`) from the first piece of work.
- **Gaps**: no coverage measurement, no tests in a real browser or on a phone, no automated accessibility checks. The UI tests do not cover saving an edited card or cancelling the editor; `editCard` itself is tested.

## Static Checks

TypeScript strict mode only. There is no linter or formatter configuration, although the style is consistent.

## CI/CD

`.github/workflows/deploy.yml`, on push to `main` or by hand:

1. Install, test, type check and build
2. Publish `dist/` to GitHub Pages, one publish at a time
3. Open the published page and check that it contains the app's root element

Permissions are minimal for each job. Pull requests trigger nothing, so a change is first tested in CI after it reaches `main`. The final check does not run the app. There is no rollback step and no monitoring or error reporting.

## Security and Privacy

- No secrets, network calls or raw HTML insertion in the code.
- Saved data is checked in full before use.
- No Content Security Policy; see [architecture.md](architecture.md).

## Technical Debt

| Item | Location | Effect |
|---|---|---|
| Unsaved entries are lost on reload or Cancel | `src/components/CardEditor.tsx:52`, `:127` | Up to 24 numbers must be entered again |
| Error marks stay until the next Save | `src/components/CardEditor.tsx:63`, `:86-89` | A corrected square still looks wrong |
| Grid size as a literal | `src/components/CardEditor.tsx:53`, `src/components/CardGrid.tsx:56` | Low; the constants exist |
| No error boundary | `src/main.tsx:11` | A render error leaves a blank page |
| No migration path for saved data | `src/storage/storage.ts:66-86` | A stricter format would make existing data unreadable |

There are no TODO, FIXME or HACK comments and no suppressed checks.
