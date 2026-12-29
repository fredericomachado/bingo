# Dependencies

Versions and purposes are in [technology-stack.md](technology-stack.md).

## External Dependencies

- **Runtime (2)**: `react`, `react-dom`. Nothing else is shipped to the phone.
- **Development (10)**: `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `jsdom`, `typescript`, `vite`, `vitest`.
- All are declared with caret ranges and pinned by `package-lock.json`; CI installs with `npm ci`.
- There is no image, camera or text-recognition library. `canvas` appears in the lockfile only as an optional peer of `jsdom` and is not a dependency of the project.
- No known-vulnerability check was run, and the repo has no automated dependency updates.

## Services

- GitHub Actions: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5` (pinned by major version tag)
- GitHub Pages: hosting

## Internal Dependencies

Single package, so there are no cross-package dependencies. Between modules:

| Module | Imports |
|---|---|
| `src/main.tsx` | `App`, `styles.css` |
| `src/App.tsx` | All components except `CardGrid`; `domain/match`, `domain/types`, `storage/storage` |
| `src/components/CardEditor.tsx` | `domain/card`, `domain/types` |
| `src/components/CardList.tsx` | `CardGrid`; types from `domain/match`, `domain/types` |
| `src/components/CardGrid.tsx` | `domain/card`, `domain/rules`, `domain/types` |
| `src/components/MatchPanel.tsx` | `domain/card`, `domain/rules`; types from `domain/match`, `domain/types` |
| `src/components/RulePicker.tsx` | `domain/card`, `domain/rules`, `domain/types` |
| `src/components/ConfirmDialog.tsx` | None |
| `src/domain/match.ts` | `domain/card`, `domain/rules`, `domain/types` |
| `src/domain/rules.ts` | `domain/card`, `domain/types` |
| `src/domain/card.ts`, `src/domain/types.ts` | None |
| `src/storage/storage.ts` | `domain/card`, `domain/match`, `domain/rules`, `domain/types` |

There are no circular imports.

## Change Impact

- `src/domain/card.ts` is the most widely used module (seven direct importers besides tests and test helpers).
- `Card` and `AppState` are also the saved format: a change to them affects `storage.ts` and data already on people's phones. The key carries a version (`v1`), but there is no migration code.
- `CardEditor` has one user, `App`.
