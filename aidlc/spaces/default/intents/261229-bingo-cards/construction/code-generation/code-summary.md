# Code Summary: Bingo Cards

A phone web app built with TypeScript, React and Vite. It has no server: everything is saved in the browser's `localStorage`.

## Run it

- `npm install --cache node_modules/.npm-cache` (the cache option is only needed while `~/.npm` has root-owned files)
- `npm run dev` for development, or `npm run build` to create `dist/`
- `npm test` for the tests

## Files

| Path | Holds |
|---|---|
| `src/domain/` | Card checks, ways to win and match logic, with no screen or storage code |
| `src/storage/storage.ts` | Loading, checking and saving data |
| `src/App.tsx`, `src/components/`, `src/styles.css` | Screens: match, card list, card editor, how to win, confirmation |
| `src/**/*.test.ts(x)`, `src/test-setup.ts`, `src/test-helpers.ts` | Tests and their setup |
| `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx` | Project setup and entry point |

`dist/` and `node_modules/` are generated.

## Key decisions

- Marks and winners are worked out from the cards, the way to win and the entered numbers, never stored. Removing a mistyped number therefore corrects everything at once.
- After a BINGO, changing a card or the way to win asks first, then starts a new match.
- Saved data that cannot be read is copied to a separate key before anything is written over it, and the app says so. If the copy fails, nothing is overwritten.
- The build uses relative paths, so any static host can serve it.

## Tests

- 68 passed, 0 failed, in 5 files. The type check and production build pass.
- Written but not run: none.
- Not covered by an automated test:
  - NFR1: page width and button height need a real browser.
  - NFR3: the test times working out winners for 200 cards, not drawing them on screen.
  - NFR4: checked by searching the build for network calls. None were found.

## Deviations from the plan

- `jsdom` is 28.1.0, not the latest. Newer versions need Node 22.22.2 or later, and this machine has 22.15.1. It is used only for tests.
- 68 tests instead of about 28, because many repeat one check for each shape or kind of bad data.
- Entering a number with no cards is refused, because it would lock an empty card list. This is not in the requirements.
- A `typecheck` script and `src/test-helpers.ts` were added.

## Known limits

- With the app open in two tabs, the last tab to save wins, so cards added in the other tab can be lost.
- `.gitignore` does not list `node_modules/` or `dist/`. Both should be added before the first commit.
