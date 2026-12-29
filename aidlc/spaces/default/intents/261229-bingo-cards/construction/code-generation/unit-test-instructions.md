# Unit Test Instructions: Bingo Cards

## Setup

- Node 22.12 or later.
- Install once from the workspace root: `npm install --cache node_modules/.npm-cache`
- Vitest runs in `jsdom`, configured in `vite.config.ts`, with `src/test-setup.ts` loading the `jest-dom` matchers.

## Run

```bash
npx vitest run src/domain/card.test.ts src/domain/rules.test.ts src/domain/match.test.ts src/storage/storage.test.ts src/App.test.tsx
```

## Scope and coverage

- Minimal strategy: at least one test per requirement and one happy path per component, about 28 tests. Each test name starts with the requirement ID it checks.
- Each test file also covers at least two error or edge cases.
- No line-coverage floor applies to this plan.

## Mocking

- Domain tests use no mocks.
- Storage tests use the `jsdom` `localStorage`, and make `setItem` throw to imitate full or blocked storage.
- Screen tests render the real `App` with real domain and storage code.

## Test data

- Build cards with a small helper that returns a valid card, with overrides for the squares a test cares about.
- Clear `localStorage` before every test.
