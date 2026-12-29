# Code Generation Plan: Scan a Card with the Camera

## Summary

- Builds: a "Scan card" button in the card editor that reads a printed card with the phone's camera, fills in the squares and marks the unsure ones yellow
- Touches: `src/scan/` (new), `src/components/CardScanner.tsx` (new), `src/components/CardEditor.tsx`, `src/styles.css`, `vite.config.ts`, `package.json`, `package-lock.json`
- Tests: about 20 unit and component tests, including real number reading on generated card pictures, run with Vitest

## Technology

- **Tesseract.js 7** (Apache-2.0) reads the numbers in the browser, in a Web Worker. `@tesseract.js-data/eng` (MIT) holds its trained data. Both are served from the app's own site.
- Alternatives rejected: an online service (Q5 keeps the picture on the phone); the browser's own `TextDetector` (not available in Safari); a digit model trained for this app (needs a labelled set of card photos we do not have).
- No other new package. No user stories exist in this plan, so steps map to requirement IDs.

## Design decisions

- **The frame finds the squares.** The picture is cropped to the on-screen frame and split into 5x5. Each square is cleaned and read on its own, digits only, so a number can never land in another square because of reading order.
- **Slightly crooked pictures.** Each square is cut a little larger than its share. Ink that belongs to a neighbour, or that is part of a grid line, is dropped by looking at connected shapes, not by a fixed margin.
- **Pictures are plain pixel arrays.** Splitting and cleaning are pure functions with no canvas, and squares are handed to the reader as image bytes. The same code therefore runs in the browser and in the accuracy test.
- **Yellow reuses the card rules.** `checkCard` already finds missing, out-of-range and repeated numbers; low reader confidence is the only new reason. The confidence limit is one named constant, set from the results on the test pictures.
- **The editor stays mounted while scanning**, so cancelling or failing leaves its numbers as they were.
- **Nothing new is saved.** `Card`, `AppState` and the storage key do not change. Yellow is screen state only.
- **Loaded only on demand.** `tesseract.js` is a dynamic import, started when the scanner opens.

## Files changed in existing code

| File | Change | Impact |
|---|---|---|
| `src/components/CardEditor.tsx` | Scan button, scanner, yellow squares, message | Medium: used by `App`; its props do not change |
| `src/styles.css` | New classes; yellow input style | Low |
| `vite.config.ts` | Serve and publish the reading files; correct the comment that says the app makes no requests | Medium: affects the build |
| `package.json`, `package-lock.json` | Two packages | Low |

Undo: revert the change. No saved data is touched.

## Steps

- [x] **Step 1: Baseline.** Run the whole existing suite and `npm run build` on the unchanged code, and record the results for the code summary.
- [x] **Step 2: Packages and reading files.** Install `tesseract.js` and `@tesseract.js-data/eng`. In `vite.config.ts`, add a small plugin that serves the reading files in development and publishes them in the build, under `ocr/`: the worker script with its licence file, the LSTM core files the installed version chooses between, and the compressed English data (the smaller integer version). Take the file names from the installed packages and fail the build with a clear message if one is missing. (NFR6)
- [x] **Step 3: Test runner.** Check that the command in `unit-test-instructions.md` starts.
- [x] **Step 4: Picture handling.** `src/scan/picture.ts`, pure functions: map the on-screen frame to camera pixels when the view is cropped to fit; crop; split into 25 squares; turn to black on white for dark-on-light and light-on-dark squares; drop grid lines and neighbours' ink; report a square with no ink as blank; scale and pad for the reader; encode as image bytes. (FR6.3, FR7.1)
- [x] **Step 5: Picture tests.** `src/scan/picture.test.ts`. (FR6.3, FR7.1)
- [x] **Step 6: Scan result.** `src/scan/result.ts`, pure: turn 25 readings (text and confidence) into the editor's entries and the set of unsure squares. The centre is always empty and never unsure. No number at all is its own outcome. (FR6.4, FR6.5, FR7.1, FR7.2)
- [x] **Step 7: Scan result tests.** `src/scan/result.test.ts`. (same IDs as Step 6)
- [x] **Step 8: Reader.** `src/scan/reader.ts`: load Tesseract.js on demand from `ocr/` with absolute addresses, digits only, one word per square; read the 24 squares, skipping blank ones; free the worker when done or cancelled. A failed or stalled download becomes a clear error, never an endless wait, and the next try starts afresh. (FR6.3, FR8.2, NFR5, NFR6)
- [x] **Step 9: Accuracy test.** `src/scan/reader.test.ts`: read generated pictures of printed cards with the real Tesseract engine from `node_modules`, with no network. Cover a clean card, and one slightly rotated, blurred and unevenly lit. Each must give at least 22 of 24. Also check a failed load. Record the counts and the time taken. (NFR7, FR8.2)
- [x] **Step 10: Camera.** `src/scan/camera.ts`: open the back camera, take one picture as pixels, stop every track, and turn browser errors into three cases: permission refused, no camera, not offered by this browser or not HTTPS. (FR6.2, FR8.1, NFR5)
- [x] **Step 11: Scanner screen.** `src/components/CardScanner.tsx` and styles: live view with a 5x5 frame, a hint to put only the 25 squares inside it, "Take picture", "Cancel", progress while reading, and every failure with "Try again" and "Type the numbers". The camera stops on picture, cancel and unmount, including when permission arrives after leaving. Focus, `role="alert"`, `data-testid` and 48 px buttons follow the existing screens. The video plays inline and muted, as iPhones require. (FR6.2, FR6.3, FR6.5, FR8.1, FR8.2, NFR5, NFR9)
- [x] **Step 12: Card editor.** Add "Scan card"; fill in the squares; yellow squares with a description for screen readers; the message with how many to check and the reminder to compare the rest; clear yellow on edit; red wins over yellow after a refused save. Update the hint text. (FR6.1, FR6.4, FR7.2-FR7.5)
- [x] **Step 13: Screen tests.** `src/components/CardScanner.test.tsx` and `src/components/CardEditor.test.tsx`, with the camera and reader replaced by stand-ins. (FR6.1, FR6.2, FR6.4, FR6.5, FR7.3-FR7.5, FR8.1, FR8.2, NFR5)
- [x] **Step 14: Whole suite and build.** Run every test, the type check and `npm run build`. Check that `dist/ocr/` holds the files, that the first page load asks for none of them, and record their sizes. (NFR6)

## Notes for the build

- npm's shared cache on this machine has files owned by root. Install with `--cache node_modules/.npm-cache`; do not use `sudo` or change `~/.npm`.
- `.gitignore`, `.gitattributes`, `.mcp.json`, `.claude/`, `.github/` and `aidlc/` stay as they are, except for ticking the boxes in this plan.
- jsdom has no canvas or camera. Keep every use of them inside `src/scan/camera.ts`.
- The accuracy pictures can be made with the installed Google Chrome in headless mode. Store them as small compressed grayscale files in `src/scan/fixtures/`, with the numbers they show, and keep the script that makes them beside them. They must never be tuned to make the test pass.
- NFR8 and NFR9, and a real card, need a browser and a phone. Build and Test covers what a desktop browser can; the phone check comes before release.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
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
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
