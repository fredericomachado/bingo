# Technology Stack

Versions are those resolved in `package-lock.json`.

## Languages and Runtime

| Item | Version | Notes |
|---|---|---|
| TypeScript | 7.1.2 | Strict; `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` |
| JavaScript target | ES2022 | DOM type library included; the only ambient types are `vite/client` |
| CSS, HTML | - | Plain, no preprocessor |
| Node.js | 22.12 or later | Development and CI (CI uses 22) |

## Frameworks and Tools

| Tool | Version | Purpose |
|---|---|---|
| React, React DOM | 19.3.1 | UI |
| Vite | 8.4.6 | Dev server and bundler |
| @vitejs/plugin-react | 6.4.0 | React support in Vite |
| Vitest | 5.1.2 | Tests |
| jsdom | 28.1.0 | Browser stand-in for tests |
| Testing Library: react / user-event / jest-dom | 16.3.3 / 14.6.15 / 8.0.0 | UI tests |
| npm | lockfile v3 | Packages and scripts |

## Scripts

| Script | Runs |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit`, tests included |
| `npm run build` | Type check, then `vite build` |
| `npm run preview` | Serves the built files |
| `npm test` | `vitest run` |

## Build Configuration

`vite.config.ts` sets relative asset paths (`base: './'`) and turns off the module-preload polyfill, so that the app makes no requests of its own. It sets no bundle-size limit, manual chunks, worker options or browser targets beyond Vite's defaults. The size of the built bundle was not measured.

## Infrastructure

GitHub Actions and GitHub Pages. No cloud account, database or server.
