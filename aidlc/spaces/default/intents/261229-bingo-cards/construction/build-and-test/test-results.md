# Test Results: Bingo Cards

Run on 2026-12-29, macOS, Node 22.15.1.

| Check | Command | Where it ran | Result |
|---|---|---|---|
| Type check and build | `npm run build` | Node | Passed |
| Unit and component tests | The command in `unit-test-instructions.md` | jsdom (simulated browser) | 68 passed, 0 failed, 0 skipped |
| Browser check | `browser-check.mjs` | Chrome 159, headless, on this Mac, 360 px wide | 33 passed, 0 failed |
| Known vulnerabilities | `npm audit --cache node_modules/.npm-cache` | npm registry | 0 found |

## Browser check details

- **Fit (NFR1):** seven screens or states measured: empty match, card editor with errors, confirmation, BINGO, both extended how-to-win screens, and 200 winning cards. None scrolls sideways, and no control is under 44 px high.
- **Saving (NFR2):** cards and the current match were still there after a reload and after closing and reopening Chrome.
- **Speed (NFR3):** with 200 cards on screen and the processor slowed 4 times, each number took 55 to 190 ms. The slowest one made all 200 cards win at once.
- **Privacy (NFR4):** the page requested only its own files.
- **Whole matches:** two cards typed in, a BINGO with two winners, a correction after BINGO, a drawn shape, and new matches that kept the cards and the way to win.

Screens: `screen-bingo.png` and `screen-draw-shape.png`.

## Not run

- **Safari on iPhone:** no iPhone or simulator is available here.
- **Chrome on an Android phone:** checked only with desktop Chrome imitating a phone's screen size.
- **Line coverage:** not measured, because this plan sets no coverage floor.

## Failures

None.

The final target matrix is in `build-and-test-summary.md`.
