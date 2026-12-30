# Test Results: Visit Analytics

Run on 2026-12-30 on macOS. Build status: success.

| Check | Command | Where it ran | Result |
|---|---|---|---|
| Type check and build | `npm run build` | Node | Passed |
| This work's tests | The command in `unit-test-instructions.md` | jsdom | 74 passed, 0 failed, 0 skipped |
| Whole suite | `npm test` | jsdom and Node | 180 passed, 0 failed, 0 skipped |
| Banner, privacy page and counting | `visit-check.mjs` | Chrome 159, headless, on this Mac, 360 x 740 px, no internet | 31 passed, 0 failed |
| First version still works | A copy of its `browser-check.mjs` | Same Chrome | 33 passed, 0 failed |
| Scanning still works | A copy of its `scan-check.mjs` | Same Chrome, simulated camera | 34 passed, 0 failed |
| Card numbers still work | A copy of `card-number-check.mjs` | Same Chrome | 17 passed, 0 failed |
| Known vulnerabilities | `npm audit --cache node_modules/.npm-cache` | npm registry | 0 found |

The 74 tests are part of the whole suite.

Screens: `screen-banner.png`, `screen-banner-bingo.png` and `screen-privacy.png`.

## Failures

One, in the check itself. The first run of `visit-check.mjs` had 30 passed and 1 failed (NFR1): the script entered a number that its second tab had already entered, so the app showed its normal "already entered" message. The script now uses another number. The app did not change.

## Not run

- **Google itself:** a stand-in replaced Google's script. The check shows what the app asks for and hands over, not that Google receives it, that its cookies have the expected names, or that its off switch works. This needs a real measurement ID and the published app.
- **Counting a scanned card in a browser:** tested in jsdom only.
- **A phone or a screen reader:** the names and roles a screen reader uses were read from Chrome; no screen reader was used.
- **Line coverage:** not measured, because this plan sets no coverage floor.

The final target matrix is in `build-and-test-summary.md`.
