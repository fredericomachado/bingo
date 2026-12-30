# Test Results: App in Four Languages

Run on 2026-12-30 on macOS. Build status: success.

| Check | Command | Where it ran | Result |
|---|---|---|---|
| Type check and build | `npm run build` | Node | Passed |
| This work's tests | The command in `unit-test-instructions.md` | jsdom | 177 passed, 0 failed, 0 skipped |
| Whole suite | `npm test` | jsdom and Node | 226 passed, 0 failed, 0 skipped |
| Four languages | `language-check.mjs` | Chrome 159, headless, on this Mac, 360 x 740 px, no internet | 84 passed, 0 failed |
| First version still works | A copy of its `browser-check.mjs` | Same Chrome, in English | 33 passed, 0 failed |
| Scanning still works | A copy of its `scan-check.mjs` | Same Chrome, in English, simulated camera | 34 passed, 0 failed |
| Card numbers still work | A copy of `card-number-check.mjs` | Same Chrome, in English | 17 passed, 0 failed |
| Visit analytics still works | A copy of its `visit-check.mjs` | Same Chrome, in English, build without a Google ID | 31 passed, 0 failed |
| Known vulnerabilities | `npm audit --cache node_modules/.npm-cache` | npm registry | 0 found |

The 177 tests are part of the whole suite. The copies differ from the originals only in asking Chrome for English, because the app now follows the browser's language.

## What the language check does

It runs 21 checks in each language, with the phone set to `en-GB`, `pt-PT`, `es-MX` and `fr-CA`. The layout check measures every main state of each screen, including questions, error messages, a six-digit card number and a BINGO with two winners. It looks for sideways scroll, text outside its box, overlapping text, words split over two lines, and controls under 44 px. A button spoiled on purpose is found, so the check can fail.

Screens: `screen-<language>-main.png`, `-bingo`, `-question`, `-form` and `-privacy`, for each language.

## Failures

One, in the check itself. Its first run stopped partway because the script used storage it had just blocked, and it named three buttons wrongly. Both were fixed in the script. The app did not change.

## Not run

- **A real phone or a screen reader:** the menu's name and role were read from Chrome.
- **Safari:** only Chrome was used.
- **Two scanner messages in the layout check:** "no number could be read" and "something went wrong while reading". They use the same box as the three camera messages that were measured.
- **Line coverage:** not measured, because this plan sets no coverage floor.

The final target matrix is in `build-and-test-summary.md`.
