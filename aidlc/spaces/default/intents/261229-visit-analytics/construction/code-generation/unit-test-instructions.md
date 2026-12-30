# Unit Test Instructions: Visit Analytics

## Setup

- Node 22.12 or later.
- Dependencies are already installed; on a fresh copy, run `npm install` once from the workspace root.
- Vitest runs in `jsdom`, configured in `vite.config.ts`.

## Run

```bash
npx vitest run src/analytics/consent.test.ts src/analytics/analytics.test.ts src/components/ConsentBanner.test.tsx src/components/PrivacyPage.test.tsx src/components/CardEditor.test.tsx src/App.test.tsx
```

## Scope and coverage

- Minimal strategy: at least one test per requirement and one happy path per component, about 20 new tests. Each new test name starts with the requirement ID it checks, under an "analytics" group.
- Error cases covered: unreadable saved choice, blocked storage, wrong host, missing or malformed ID, script that does not load.
- FR3.2 (README) has no automated test; it is checked by reading. NFR3's sizes and NFR4 are checked in a real browser in Build and Test.
- No line-coverage floor applies to this plan.

## Mocking

- No test contacts Google. jsdom does not load scripts added to the page, so tests look at the script element and at `window.dataLayer`, and fire its `error` event by hand.
- The host and the measurement ID are passed in, not read from the environment.
- `App.test.tsx` passes a fake analytics object to `App`; existing tests use the default, which is unavailable in tests.
- Each test removes the script elements, cookies and globals it added.

## Test data

- Valid cards come from `src/test-helpers.ts`. The measurement ID in tests is `G-TEST123`.
