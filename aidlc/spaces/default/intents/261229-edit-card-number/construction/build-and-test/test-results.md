# Test Results: Editable Card Number and README

Run on 2026-12-29 on macOS. Build status: success.

| Check | Command | Where it ran | Result |
|---|---|---|---|
| Type check and build | `npm run build` | Node | Passed |
| This work's tests | The command in `unit-test-instructions.md` | jsdom | 83 passed, 0 failed, 0 skipped |
| Whole suite | `npm test` | jsdom and Node | 139 passed, 0 failed, 0 skipped |
| Card numbers in a browser | `card-number-check.mjs` | Chrome 159, headless, on this Mac, 360 px wide | 17 passed, 0 failed |
| First version still works | A copy of its `browser-check.mjs` | Same Chrome | 33 passed, 0 failed |
| Scanning still works | A copy of its `scan-check.mjs` | Same Chrome, simulated camera | 34 passed, 0 failed |
| Known vulnerabilities | `npm audit --cache node_modules/.npm-cache` | npm registry | 0 found |

The first command's 83 tests are part of the whole suite.

Screens: `screen-card-form.png` and `screen-taken-number.png`.

## Not run

- **A phone:** the number keypad was checked as a setting of the field, not seen on a phone.
- **A screen reader:** the label, the error link and the alert are in the page and tested in jsdom; no screen reader was used.
- **Line coverage:** not measured, because this plan sets no coverage floor.

## Failures

None. The final target matrix is in `build-and-test-summary.md`.
