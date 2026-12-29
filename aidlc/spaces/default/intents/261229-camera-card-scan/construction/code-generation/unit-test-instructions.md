# Unit Test Instructions: Scan a Card with the Camera

## Setup

- Node 22.12 or later.
- Install once from the workspace root: `npm install --cache node_modules/.npm-cache`
- Vitest runs in `jsdom`, configured in `vite.config.ts`. `src/scan/reader.test.ts` runs in the Node environment, set at the top of the file.

## Run

```bash
npx vitest run src/scan/picture.test.ts src/scan/result.test.ts src/scan/reader.test.ts src/components/CardScanner.test.tsx src/components/CardEditor.test.tsx
```

## Scope and coverage

- Minimal strategy: at least one test per requirement and one happy path per component, about 20 tests. Each test name starts with the requirement ID it checks.
- Each test file also covers at least two error or edge cases.
- The accuracy test must give at least 22 of 24 numbers on every picture (NFR7). This limit is not lowered to make it pass.
- No line-coverage floor applies to this plan.

## Mocking

- `picture.test.ts` and `result.test.ts` use no mocks.
- `reader.test.ts` uses the real Tesseract engine and the trained data from `node_modules`, with no network. Only the failed-load test replaces it.
- Screen tests replace `src/scan/camera.ts` and `src/scan/reader.ts`, and use the real result and card rules.

## Test data

- Card pictures are in `src/scan/fixtures/`, with the numbers each one shows.
- Valid cards come from `src/test-helpers.ts`.
