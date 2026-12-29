# Code Quality Assessment

Based on reading the code. Tests and builds were not run.

## Summary

| Area | Rating | Evidence |
|---|---|---|
| Naming | Good | Domain words used consistently in code, UI and tests |
| Function size | Good | Domain functions are short; the longest units are component bodies and `cleanSquare` in `picture.ts` |
| Error handling | Good | Refusals carry reasons; storage, camera and reading failures are logged and shown |
| Test presence | Good | Domain, storage, card reading and main UI flows are covered |
| Duplication | Good | Minor: the grid indexes are repeated in `rules.ts` and `CardGrid.tsx` |
| Dead code | Good | None found; the compiler rejects unused locals and parameters |
| Project documentation | Poor | No README and no license file |

## Tests

| File | Covers |
|---|---|
| `src/domain/card.test.ts` | Column ranges, missing, repeated and non-whole numbers, text parsing |
| `src/domain/match.test.ts` | IDs, lock, entering and removing numbers, winners, 200 cards within 1 second |
| `src/domain/rules.test.ts` | Every way to win, one square short of each |
| `src/storage/storage.test.ts` | Round trip, blocked or full storage, unreadable data |
| `src/scan/camera.test.ts` | Back camera, turning it off, each camera problem |
| `src/scan/picture.test.ts` | Finding, cutting and cleaning the squares |
| `src/scan/reader.test.ts` | Accuracy with the real engine (at least 22 of 24 numbers on four pictures), loading failures, closing |
| `src/scan/result.test.ts` | Entries and unsure squares |
| `src/components/CardEditor.test.tsx` | Scanning into a new or saved card, checking and changing scanned numbers |
| `src/components/CardScanner.test.tsx` | Taking the picture, leaving, each problem |
| `src/App.test.tsx` | Full flows through the real app: cards, rules, match, saving |

- **Setup**: Vitest with jsdom; `src/test-setup.ts` clears `localStorage` before each test and unmounts after it. Vitest functions are imported, not global. `reader.test.ts` runs in the Node environment.
- **Style**: UI tests find elements by `data-testid`. Most render the whole `App`; the editor and the scanner also have test files of their own. `cardNumbers()` in `src/test-helpers.ts` builds valid cards.
- **Browser API mocks**: `vi.spyOn` on `Storage.prototype` and `console.error`; the component tests replace `scan/camera` and `scan/reader` with `vi.mock`.
- **Naming**: titles start with requirement IDs (`FR1.3`, `NFR2`) from earlier pieces of work, so a new piece of work needs IDs that do not clash.
- **Gaps**: no coverage measurement, no tests in a real browser or on a phone, no automated accessibility checks. No test saves an edited card through the whole app, or cancels the editor; `editCard` and the editor are tested separately.

## Static Checks

TypeScript strict mode only. There is no linter or formatter configuration, although the style is consistent.

## CI/CD

`.github/workflows/deploy.yml`, on push to `main` or by hand:

1. Install, test, type check and build
2. Publish `dist/` to GitHub Pages, one publish at a time
3. Open the published page and check that it contains the app's root element

Permissions are minimal for each job. Pull requests trigger nothing, so a change is first tested in CI after it reaches `main`. The final check does not run the app. There is no rollback step and no monitoring or error reporting.

## Security and Privacy

- No secrets, calls to outside services or raw HTML insertion in the code.
- Camera pictures stay in memory and are read on the phone.
- Saved data is checked in full before use.
- No Content Security Policy; see [architecture.md](architecture.md).

## Technical Debt

| Item | Location | Effect |
|---|---|---|
| No README | Project root | How to run, test, build, publish and use the app is not written down |
| Unsaved entries are lost on reload or Cancel | `src/components/CardEditor.tsx:60`, `:189` | Up to 24 numbers must be entered again |
| Error marks stay until the next Save or scan | `src/components/CardEditor.tsx:87-95` | A corrected square still looks wrong |
| Grid size as a literal | `src/components/CardEditor.tsx:61`, `src/components/CardGrid.tsx:56` | Low; the constants exist |
| No error boundary | `src/main.tsx:11` | A render error leaves a blank page |
| No migration path for saved data | `src/storage/storage.ts:66-86` | A stricter format would make existing data unreadable |

There are no TODO, FIXME or HACK comments and no suppressed checks.
