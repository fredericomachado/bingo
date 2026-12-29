# Unit Test Instructions: Editable Card Number and README

## Setup

- Node 22.12 or later.
- Dependencies are already installed; on a fresh copy, run `npm install` once from the workspace root.
- Vitest runs in `jsdom`, configured in `vite.config.ts`.

## Run

```bash
npx vitest run src/domain/match.test.ts src/storage/storage.test.ts src/components/CardEditor.test.tsx src/App.test.tsx
```

## Scope and coverage

- Minimal strategy: at least one test per requirement and one happy path per component, about 10 new tests. Each new test name starts with the requirement ID it checks, under a "card number" group.
- Error cases covered: a taken number, an empty field, text, a decimal, 0 and 1000000.
- FR2.1 to FR2.3 (README) have no automated test; they are checked by reading the README against the app.
- No line-coverage floor applies to this plan.

## Mocking

- `match.test.ts` uses no mocks. `storage.test.ts` and `App.test.tsx` use jsdom's `localStorage`.
- `CardEditor.test.tsx` replaces the camera and the reader, and uses the real card rules.

## Test data

- Valid cards come from `src/test-helpers.ts`.
