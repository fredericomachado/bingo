# Technology Stack

Versions are those resolved in `package-lock.json`.

## Languages and Runtime

| Item | Version | Notes |
|---|---|---|
| TypeScript | 7.1.2 | Strict; `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` |
| JavaScript target | ES2022 | DOM type library included; the only ambient types are `vite/client`. The library types cover `Intl.ListFormat` and `Intl.PluralRules` |
| CSS, HTML | - | Plain, no preprocessor; the page is UTF-8 |
| Node.js | 22.12 or later | Development and CI (CI uses 22) |

## Frameworks and Tools

| Tool | Version | Purpose |
|---|---|---|
| React, React DOM | 19.3.1 | UI |
| tesseract.js, with tesseract.js-core | 7.0.0 | Reads digits from pictures, in a Web Worker |
| @tesseract.js-data/eng | 1.0.0 | Trained data for the reader |
| Vite | 8.4.6 | Dev server and bundler |
| @vitejs/plugin-react | 6.4.0 | React support in Vite |
| Vitest | 5.1.2 | Tests |
| jsdom | 28.1.0 | Browser stand-in for tests |
| Testing Library: react / user-event / jest-dom | 16.3.3 / 14.6.15 / 8.0.0 | UI tests |
| npm | lockfile v3 | Packages and scripts |

There is no translation, routing, state, analytics, logging or error-reporting library.

## Scripts

| Script | Runs |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit`, tests included |
| `npm run build` | Type check, then `vite build`; output in `dist/` |
| `npm run preview` | Serves the built files |
| `npm test` | `vitest run` |

`node src/scan/fixtures/make-fixtures.mjs` makes the test pictures again. It needs Google Chrome and is not part of any script or of CI.

## Build Configuration

`vite.config.ts` sets relative asset paths (`base: './'`) and turns off the module-preload polyfill, so that the app requests nothing by itself until a card is scanned. A plugin in the same file publishes the reading files under `ocr/`; the build stops with a message if they are not installed. It sets no bundle-size limit, manual chunks or browser targets beyond Vite's defaults. The size of the built files was not measured.

Environment variables are not used; see [architecture.md](architecture.md#build-time-configuration).

## Infrastructure

GitHub Actions and GitHub Pages. No cloud account, database or server.
