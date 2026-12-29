# Code Summary: Scan a Card with the Camera

"Scan card" in the card editor opens the camera with a 5x5 frame, reads the card on the phone and fills in the squares, with unsure ones in yellow. It works in desktop Chrome with a simulated camera. It has not been tried on a phone or with a real card.

## Files

| File | What it does |
|---|---|
| `src/scan/picture.ts` (new) | Cuts the framed picture into 25 squares and cleans each one |
| `src/scan/reader.ts` (new) | Loads Tesseract.js on demand and reads the squares |
| `src/scan/result.ts` (new) | Turns readings into editor entries and unsure squares |
| `src/scan/camera.ts` (new) | Opens the camera, takes one picture, turns the camera off |
| `src/scan/fixtures/` (new) | Four generated card pictures (555 KB), their numbers and the script that makes them |
| `src/components/CardScanner.tsx` (new) | The scanning screen |
| `src/components/CardEditor.tsx` | Scan button, yellow squares, message on what to check |
| `src/styles.css` | Styles for the above |
| `vite.config.ts` | Publishes the reading files under `ocr/`, with their licences |
| `package.json`, `package-lock.json` | `tesseract.js`, `@tesseract.js-data/eng` |
| `src/test-setup.ts` | One line, so tests can also run without a browser environment |
| Six `*.test.ts(x)` files (new) | In `src/scan/` and `src/components/` |

## Key decisions

- Each square is read on its own, digits only. Digits are moved slightly apart first, because 11 was otherwise often read as 1.
- A square is yellow below a confidence of 80, or when the card rules reject its number.
- Reading software starts to download once the camera opens, so a refused camera costs nothing. About 7 MB per phone, before any compression by the host.
- A download with no progress for 90 seconds, or a square that takes 20 seconds, is given up with a message.
- Saved data is unchanged.

## Tests

| | Files | Tests |
|---|---|---|
| Before the change | 5 | 68 passed |
| After | 11 | 112 passed |

Type check and production build pass.

**Accuracy (NFR7: at least 22 of 24).** The four pictures (bold sans, bold serif, tilted and badly lit, coloured) each read 24 of 24. In a wider one-time check on 420 random generated cards, 10,018 of 10,080 numbers were right and one card fell below 22. Two wrong numbers were not marked yellow. All of these are generated pictures, not photos.

**In headless Chrome, on the published build at 360 px wide:** three pictures read 24 of 24 through a simulated camera; blocked downloads gave the message and "Try again" worked; no sideways scrolling; no button under 44 px; requests went only to the app's own site; nothing was stored.

## Not run

- Real camera capture on iPhone Safari and Android Chrome, with their permission prompts (NFR9), and the 10-second limit on a phone (NFR8). Both need a phone and the HTTPS site.
- A real paper card.
- Two of the three published engine variants. The browser picks one by device, and Chrome used the newest.
- A full scan under `npm run dev`; only the serving of the reading files was checked.

## Deviations from the plan

- 44 new tests instead of about 20.
- `src/scan/camera.test.ts` was added, because the screen tests replace the camera.
- `src/test-setup.ts` was changed (see Files).
- The download starts when the camera opens, not when the scanner opens.
- The engine's licence file is published too.

## Known limits

- A wrong number can still look sure; the message to compare the rest is the safeguard.
- The frame must line up. With it off by about 15% of a square, 7 of 84 generated cards fell below 22.
- The frame is square, so a card with clearly oblong squares will not line up well.
- If only the trained data fails to load, that worker stays in memory until the page closes.
