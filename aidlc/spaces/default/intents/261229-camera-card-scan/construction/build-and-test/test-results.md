# Test Results: Scan a Card with the Camera

Run on 2026-12-29, macOS, Node 22.15.1.

| Check | Command | Where it ran | Result |
|---|---|---|---|
| Type check and build | `npm run build` | Node | Passed |
| This feature's tests | The command in `unit-test-instructions.md` | jsdom, and Node for the reader | 38 passed, 0 failed, 0 skipped |
| Whole suite | `npm test` | jsdom and Node | 112 passed, 0 failed, 0 skipped |
| Scanning in a browser | `scan-check.mjs` | Chrome 159, headless, on this Mac, 360 px wide, simulated camera | 34 passed, 0 failed |
| First version still works | A copy of the first version's `browser-check.mjs` | Same Chrome | 33 passed, 0 failed |
| Known vulnerabilities | `npm audit --cache node_modules/.npm-cache` | npm registry | 0 found |

`camera.test.ts` is not in the feature command but is part of the whole suite.

## Browser details

**Accuracy and time.** Time is from tapping "Take picture" to seeing the numbers.

| Card picture | Engine | Right | Yellow | Time |
|---|---|---|---|---|
| Clean | Newest | 24 of 24 | 0 | 163 ms |
| Coloured | Newest | 24 of 24 | 0 | 174 ms |
| Tilted, badly lit | Newest | 24 of 24 | 0 | 238 ms |
| Tilted, badly lit | For older phones | 24 of 24 | 0 | 173 ms |
| Tilted, badly lit | For the oldest phones | 24 of 24 | 0 | 382 ms |

The browser picks one of the three published engines for the device. All three were tried here, including the two that Code Generation had not run.

- **Correcting:** a yellow square was changed, lost its yellow, and the corrected card was saved.
- **Privacy:** the camera was off after the picture and after Cancel. Only the cards were stored. Every request was a download from the app's own site.
- **Downloads:** opening the app loads no reading files. Cutting the connection for each of the four downloads in turn gave the message, and "Try again" then read 24 of 24.
- **Camera refused:** explained, and typing still works.

Screens: `screen-scanner.png` and `screen-after-scan.png`.

## Not run

- **iPhone Safari and Android Chrome:** no phone is available here. Camera choice, permission prompts, focus and speed on a phone are unknown.
- **A real paper card:** every picture so far is generated.
- **Line coverage:** not measured, because this plan sets no coverage floor.

## Failures

None left. The first run of `scan-check.mjs` timed out in the failed-download check. The cause was the check, not the app: its way of blocking downloads did not take effect, so the scan succeeded. The check now cuts the connection at the server, one file at a time.

The final target matrix is in `build-and-test-summary.md`.
