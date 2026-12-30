# Code Quality Assessment

Based on reading the code. Tests and builds were not run.

## Summary

| Area | Rating | Evidence |
|---|---|---|
| Naming | Good | Domain words used consistently in code, UI and tests |
| Function size | Good | Domain functions are short; the longest units are component bodies and `cleanSquare` in `picture.ts` |
| Error handling | Good | Refusals carry reasons; storage, camera and reading failures are logged and shown |
| Test presence | Good | Domain, storage, card reading and main UI flows are covered |
| Duplication | Good | Minor: the grid indexes are repeated in `rules.ts` and `CardGrid.tsx`, and words such as "Cancel" in several components |
| Dead code | Good | None found; the compiler rejects unused locals and parameters |
| Project documentation | Fair | The README explains how to use the app, not how to run, test, build or publish it. No license file |

## Tests

11 test files with 105 test definitions, or 139 cases when `it.each` rows are counted.

| File | Covers |
|---|---|
| `src/domain/card.test.ts` | Column ranges, missing, repeated and non-whole numbers, text parsing |
| `src/domain/match.test.ts` | Card numbers, lock, entering and removing numbers, winners, 200 cards within 1 second |
| `src/domain/rules.test.ts` | Every way to win, one square short of each |
| `src/storage/storage.test.ts` | Round trip, blocked or full storage, unreadable data, data saved by the earlier version |
| `src/scan/camera.test.ts` | Back camera, turning it off, each camera problem |
| `src/scan/picture.test.ts` | Finding, cutting and cleaning the squares |
| `src/scan/reader.test.ts` | Accuracy with the real engine (at least 22 of 24 numbers on four pictures), loading failures, closing |
| `src/scan/result.test.ts` | Entries and unsure squares |
| `src/components/CardEditor.test.tsx` | The card number field; scanning into a new or saved card, checking and changing scanned numbers |
| `src/components/CardScanner.test.tsx` | Taking the picture, leaving, each problem |
| `src/App.test.tsx` | Full flows through the real app: cards, card numbers, rules, match, saving |

- **Setup**: Vitest with jsdom; `src/test-setup.ts` clears `localStorage` before each test and unmounts after it. Vitest functions are imported, not global. `reader.test.ts` runs in the Node environment.
- **Style**: UI tests find most elements by `data-testid`, and some headings, buttons and fields by their English name. Most render the whole `App`; the editor and the scanner also have test files of their own. `cardNumbers()` in `src/test-helpers.ts` builds valid cards.
- **Browser API mocks**: `vi.spyOn` on `Storage.prototype` and `console.error`; the component tests replace `scan/camera` and `scan/reader` with `vi.mock`.
- **Naming**: titles start with requirement IDs (`FR1.3`, `NFR2`). The card number work reused IDs of the first version, so an ID alone no longer names one requirement.
- **Network**: no unit test watches or blocks requests, so one added to `App` would really be sent during `npm test`, and none would fail because of it.
- **Gaps**: no coverage measurement, no tests in a real browser or on a phone in CI, no automated accessibility checks. No test loads `index.html` or `main.tsx`, or cancels the editor.

### Tests that depend on English text

About 53 assertions in 36 test definitions:

| Test file | Assertions | Test definitions |
|---|---|---|
| `src/App.test.tsx` | 25 | 16 of 19 |
| `src/components/CardEditor.test.tsx` | 7 | 6 of 9 |
| `src/components/CardScanner.test.tsx` | 6 | 4 of 7 |
| `src/domain/match.test.ts` | 8 | 5 of 26 |
| `src/domain/rules.test.ts` | 4 | 2 of 9 |
| `src/storage/storage.test.ts` | 3 | 3 of 8 |

- Two helpers also find things by English text: `App.test.tsx:48` ("Card N") and `CardEditor.test.tsx:90` ("Card number").
- UI tests can stay as they are while they run in English with the same wording.
- The domain and storage tests change if those files return codes instead of sentences.

## Browser Check Scripts

Earlier pieces of work left scripts that drive installed Google Chrome against `dist/`, or against the live site when given its address. They are kept with those records, outside the app, and neither `npm test` nor the workflow runs them. This section is carried over from the previous notes; the scripts were not opened again in this scan.

| Script | Relevant checks |
|---|---|
| `scan-check.mjs` (card scan) | Every request is a GET to the app's own address (`:287-290`). `localStorage` holds only `bingo-cards:v1`, with no IndexedDB or Cache Storage (`:285`). Opening the app loads no reading files (`:245`) |
| `card-number-check.mjs` (card number) | No uncaught page errors (`:228`). It does not look at requests |
| `browser-check.mjs` (first version) | Not read |

Run against the live site, they open it like a visitor would. A language saved under its own key would fail the storage check in `scan-check.mjs`. Whether the scripts look for English text was not checked.

## Static Checks

TypeScript strict mode only. There is no linter or formatter configuration, although the style is consistent.

## CI/CD

`.github/workflows/deploy.yml`, on push to `main` or by hand:

1. Install, test, type check and build, in one job
2. Publish `dist/` to GitHub Pages, one publish at a time
3. Get the published page with `curl` and check that it contains the app's root element, not any text; scripts on the page do not run

Permissions are minimal for each job. No step has build-time variables or secrets. Pull requests trigger nothing, so a change is first tested in CI after it reaches `main`. There is no rollback step and no monitoring, visit counting or error reporting.

## Documentation

`README.md` is in English and names buttons and options word for word, so it must follow any change to them.

## Security and Privacy

- No secrets, calls to outside services, tracking or raw HTML insertion in the code.
- Camera pictures stay in memory and are read on the phone.
- Saved data is checked in full before use.
- No Content Security Policy; see [architecture.md](architecture.md#what-loading-the-page-does).
- What has been promised to people is listed in [business-overview.md](business-overview.md#privacy-promises).

## Technical Debt

| Item | Location | Effect |
|---|---|---|
| English text spread over the code, with no shared list | [code-structure.md](code-structure.md#visible-text) | A new language touches 12 source files and `index.html` |
| Domain and storage return finished sentences | `src/domain/match.ts:21-28`, `src/storage/storage.ts:9-15` | Translating only the components is not enough |
| Wrong squares are grouped by shown text | `src/components/CardEditor.tsx:47-54` | Two problems with the same translation would be merged |
| No developer instructions | `README.md` | How to run, test, build and publish is not written down |
| Unsaved entries are lost on reload or Cancel | `src/components/CardEditor.tsx:64`, `:213` | Up to 24 numbers must be entered again |
| Error marks stay until the next Save or scan | `src/components/CardEditor.tsx:92-100` | A corrected entry still looks wrong |
| Suggested number can be too high | `src/domain/match.ts:111`, `src/App.tsx:178` | Low; after a card 999999 the app suggests 1000000 and then refuses it, so the person must type another |
| Grid size as a literal | `src/components/CardEditor.tsx:65`, `src/components/CardGrid.tsx:56` | Low; the constants exist |
| No error boundary | `src/main.tsx:11` | A render error leaves a blank page |
| No migration path for saved data | `src/storage/storage.ts:66-86` | A stricter format would make existing data unreadable |

There are no TODO, FIXME or HACK comments and no suppressed checks.
