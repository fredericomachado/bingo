# Code Summary: App in Four Languages

The whole app, including the visit analytics banner and privacy page, works in English, Brazilian Portuguese, Spanish and French. All 13 plan steps are done.

## Results

| Check | Before | After |
|---|---|---|
| Tests | 180 passed, 15 files | 226 passed, 18 files |
| Type check | clean | clean |
| `npm run build` | passes | passes |
| Main JS (gzip) | 82.20 kB | 91.70 kB |
| CSS (gzip) | 1.95 kB | 2.03 kB |

The tests and type check were run a second time after the build was handed over, with the same result.

## Files

- **New, `src/i18n/`**: `language.ts` (picks, reads and saves the language), `en.ts`, `pt-BR.ts`, `es.ts`, `fr.ts` (the texts), `messages.ts` (lists the four), `describe.ts` (turns codes into text), `LanguageProvider.tsx` (gives the screens the language, sets the page's `lang` and title)
- **New, `src/components/`**: `LanguageMenu.tsx`
- **New tests**: `src/i18n/language.test.ts`, `src/i18n/messages.test.ts`, `src/components/LanguageMenu.test.tsx`, and 10 in `src/App.test.tsx`
- **Changed**: `src/App.tsx`, `src/main.tsx`, `src/styles.css`, all eight existing screens in `src/components/`, `src/domain/card.ts`, `rules.ts` and `match.ts`, `src/storage/storage.ts`
- **`README.md`**: one item, as FR3.1 asks

No package was added. `src/analytics/`, `src/scan/`, `.env.production`, `index.html` and `vite.config.ts` are unchanged.

## Key decisions

- Rules and storage return codes with their values. The screens turn them into text, so a message already showing follows a language change.
- The other languages must match the English file's type. A missing text fails the build.
- The page title and `lang` are set before the app can start Google Analytics, which reads the title. A test checks this order.
- Edit and Delete on a card stack when their labels do not fit side by side.

## Existing tests that changed

None was removed. `match.test.ts`, `rules.test.ts` and `storage.test.ts` now expect codes where they expected English sentences. `App.test.tsx` wraps the app in the language provider, as `main.tsx` does; its existing assertions are the same.

The sentence for a drawn number outside 1 to 75 is now checked as a code and as a text, but no longer on screen or in one test from end to end.

## Deviations from the plan

- Two small extra files, `messages.ts` and `describe.ts`.
- Wrong squares are grouped by problem, and by column only for numbers out of range. Splitting every problem by column would have changed today's English messages.
- 46 new tests instead of about 15, mostly the same test repeated for each language.
- Steps 8 to 12 were written together before their tests were run.

## Not checked yet

- **Layout at 360 px (NFR2)**: jsdom has no layout. Build and Test measures it in a real browser.
- **Real phone and real screen reader**: not tried.
- **Translations by a fluent speaker (A4)**: not done. Most worth reading: the banner and privacy page in all three languages; "Anotar" and "Forma de L" in Portuguese; "cartón" and "Agregar" in Spanish; "carte", "bons numéros" and "Valider" in French.

## Side effect

Google Analytics records the page title, so its reports show visits under four titles, one per language.
