# Dependencies

Versions and purposes are in [technology-stack.md](technology-stack.md).

## External Dependencies

- **Runtime (4)**: `react`, `react-dom`, `tesseract.js`, `@tesseract.js-data/eng`. The last two reach the phone only when a card is scanned.
- **Development (10)**: `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `jsdom`, `typescript`, `vite`, `vitest`.
- All are declared with caret ranges and pinned by `package-lock.json`; CI installs with `npm ci`.
- `vite.config.ts` depends on file paths inside the installed `tesseract.js`, `tesseract.js-core` and `@tesseract.js-data/eng` packages, so an update of these can break the build.
- `canvas` appears in the lockfile only as an optional peer of `jsdom` and is not a dependency of the project.
- No known-vulnerability check was run, and the repo has no automated dependency updates.

## Services

- GitHub Actions: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5` (pinned by major version tag)
- GitHub Pages: hosting

## Internal Dependencies

Single package, so there are no cross-package dependencies. Between modules:

| Module | Imports |
|---|---|
| `src/main.tsx` | `App`, `styles.css` |
| `src/App.tsx` | All components except `CardGrid` and `CardScanner`; `domain/match`, `domain/types`, `storage/storage` |
| `src/components/CardEditor.tsx` | `CardScanner`; `domain/card`, `domain/types` |
| `src/components/CardScanner.tsx` | `domain/card`; all four `scan/` modules |
| `src/components/CardList.tsx` | `CardGrid`; types from `domain/match`, `domain/types` |
| `src/components/CardGrid.tsx` | `domain/card`, `domain/rules`, `domain/types` |
| `src/components/MatchPanel.tsx` | `domain/card`, `domain/rules`; types from `domain/match`, `domain/types` |
| `src/components/RulePicker.tsx` | `domain/card`, `domain/rules`, `domain/types` |
| `src/components/ConfirmDialog.tsx` | None |
| `src/domain/match.ts` | `domain/card`, `domain/rules`, `domain/types` |
| `src/domain/rules.ts` | `domain/card`, `domain/types` |
| `src/domain/card.ts`, `src/domain/types.ts` | None |
| `src/scan/camera.ts` | `scan/picture` |
| `src/scan/picture.ts` | `domain/card` |
| `src/scan/reader.ts` | `domain/card`, `scan/picture`; types from `scan/result`; `tesseract.js` on demand |
| `src/scan/result.ts` | `domain/card` |
| `src/storage/storage.ts` | `domain/card`, `domain/match`, `domain/rules`, `domain/types` |

There are no circular imports.

## Change Impact

- `src/domain/card.ts` is the most widely used module (11 direct importers besides tests and test helpers).
- `Card` and `AppState` are also the saved format: a change to them affects `storage.ts` and data already on people's phones. The key carries a version (`v1`), but there is no migration code.
- `CardEditor` has one user, `App`; `CardScanner` has one user, `CardEditor`.
- **Card ID** (`Card.id`) is used by:
  - `addCard`, `editCard`, `deleteCard` and `findWinners` in `match.ts`, to give, find and report cards
  - the checks in `storage.ts` (see [api-documentation.md](api-documentation.md))
  - `App`, for the editor, confirmation titles and returning focus to `card-{id}`
  - `CardList` and `CardGrid`, for the heading, React key, element ID, accessible labels and test IDs
  - `MatchPanel`, for the BINGO message
  - The delete confirmation tells the person that an ID is not used again (`src/App.tsx:104`), and tests FR1.1 and FR1.4 in `match.test.ts` check the sequence and that rule.
