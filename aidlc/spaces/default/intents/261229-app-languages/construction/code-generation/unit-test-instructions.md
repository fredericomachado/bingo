# Unit Test Instructions: App in Four Languages

## Setup

- Node 22.12 or later.
- Dependencies are already installed; on a fresh copy, run `npm install` once from the workspace root.
- Vitest runs in `jsdom`, configured in `vite.config.ts`.

## Run

```bash
npx vitest run src/i18n src/domain src/storage src/components src/App.test.tsx
```

## Scope and coverage

- Minimal strategy: at least one test per requirement and one happy path per component, about 15 new tests. Each new test name starts with the requirement ID it checks, under a "languages" group.
- Error cases covered: a damaged saved language, blocked storage, and a phone language the app does not have.
- FR3.1 (README) has no automated test; it is checked by reading. NFR2 (layout) is measured in a real browser in Build and Test.
- No line-coverage floor applies to this plan.

## Mocking

- `language.test.ts` passes its own list of browser languages, and replaces `localStorage` methods to simulate blocked storage.
- `App.test.tsx` replaces `navigator.languages` for the tests that need another language, and restores it. jsdom's own language is English.
- Domain and text tests use no mocks.

## Test data

- Valid cards come from `src/test-helpers.ts`.
