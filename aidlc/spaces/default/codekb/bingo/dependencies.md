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
- The running app uses no other service.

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
- `Card` and `AppState` are also the saved format: a change to them affects `storage.ts` and data already on people's phones. The key carries a version (`v1`), but there is no migration code. A test holds the saved text of the version before card numbers could be changed (`storage.test.ts:116-137`).
- `CardEditor` has one user, `App`; `CardScanner` has one user, `CardEditor`.
- **Requests and stored data**: an earlier check script fails when the app contacts another site or stores anything besides the cards; see [code-quality-assessment.md](code-quality-assessment.md#browser-check-scripts).
- **Card number** (`Card.id`) is used by:
  - `addCard`, `editCard`, `deleteCard` and `findWinners` in `match.ts`, to check, find and report cards
  - the checks in `storage.ts` (see [api-documentation.md](api-documentation.md#saved-data))
  - `App`, for the editor, confirmation titles and returning focus to `card-{id}`
  - `CardEditor`, for its title and the "Card number" field
  - `CardList` and `CardGrid`, for the heading, React key, element ID, accessible labels and test IDs
  - `MatchPanel`, for the BINGO message
- **Text built outside the components** is used by:

| Function or text | Used in |
|---|---|
| `squareName` | `CardEditor.tsx:51,119`, `RulePicker.tsx:129` |
| `describeRule` | `MatchPanel.tsx:61`, `RulePicker.tsx:21,27,33,37` |
| `SHAPES[…].label` | `RulePicker.tsx:40`, `rules.ts:79` |
| `findRuleProblem` | `match.ts:158`, `storage.ts:58` |
| Refusal `reason` | `App.tsx:97,116`, `CardEditor.tsx:196` |
| Refusal `cardIdProblem` | `CardEditor.tsx:148-149,198-200` |
| Storage `problem` and `reason` | `App.tsx:143-145` and `App.tsx:50` |
