# Code Generation Plan: Visit Analytics

## Summary

- Builds: a consent banner, a privacy page, and visit and feature counts sent to Google Analytics only after "Accept"
- Touches: `src/analytics/` (new), `src/components/ConsentBanner.tsx` and `PrivacyPage.tsx` (new), `src/App.tsx`, `src/components/CardEditor.tsx`, `src/main.tsx`, `src/styles.css`, `vite.config.ts` (comment), `.env.production` (new), `README.md`
- Tests: about 20 new unit and component tests, run with Vitest

## Design decisions

- **Nothing of Google's is in the page until "Accept".** The script is added by code after consent. Alternative rejected: loading it at once in Google's "consent denied" mode, because it sends messages before the visitor has chosen (FR1.2).
- **The current Google tag snippet.** Google's documentation (read 2026-12-30) loads `https://www.googletagmanager.com/gtm.js?id=<ID>`, then calls `gtag('js', new Date())`. `gtag('config')` is deprecated, so settings go through `gtag('set')`, before `gtag('js')`. No package is needed.
- **Settings sent to the tag:** `allow_google_signals: false`, `allow_ad_personalization_signals: false`, `cookie_domain: 'none'` (so the app can delete the cookies), `cookie_expires` of 365 days and `cookie_update: false`. Consent is set as `analytics_storage: 'granted'` with the three advertising kinds `'denied'`.
- **Where it counts:** only on `https://fredericomachado.github.io`, and only when a valid measurement ID (`G-` followed by letters and digits) was built in. Otherwise there is no banner, no privacy link and no request (FR2.4). A production build alone does not identify the live site.
- **Where the ID lives:** `VITE_GA_MEASUREMENT_ID` in `.env.production`, which Vite reads for `npm run build` only. It is public, so it can be committed, and the publishing workflow does not change. It stays empty until the owner gives the ID. Alternative rejected: a GitHub variable, which needs a workflow change and hides a value that is public anyway.
- **The banner is part of the page, at the top of the match screen,** not floating over it, so it cannot hide the BINGO message or the number field (NFR4).
- **The app gets its analytics as a prop** with a working default, so tests can pass a fake one and existing tests stay as they are.
- **A counted action is never repeated by a correction.** "Match started" is the first number entered and "BINGO" is the first win; both count once until the entered numbers are cleared, also when a number is removed and typed again.

## Saved data

One new `localStorage` entry, `bingo-cards:analytics:v1`, holding `choice` (`accepted` or `refused`) and `chosenAt` (ISO date and time), both asked for by FR1.3. It is written only when the visitor chooses. The saved cards are not touched (NFR2). Unreadable data counts as "not chosen yet". If the browser blocks saving, the choice holds until the page is closed.

No user stories exist in this plan, so steps map to requirement IDs.

## Files changed in existing code

| File | Change | Impact |
|---|---|---|
| `src/App.tsx` | Banner, privacy screen and link, the four counts | Medium |
| `src/components/CardEditor.tsx` | `onSave` also says whether the card was scanned | Medium: used only by `App` |
| `src/main.tsx` | Starts the counting for visitors who accepted earlier, if it is not done in `App` | Low |
| `src/styles.css` | Banner, privacy page and footer | Low |
| `vite.config.ts` | Comment only: the app may now also ask for Google's script after consent | Low |
| `README.md` | One item under "Good to know" (FR3.2 asks for it) | Low |

Undo: revert the change. Cards are unaffected.

## Steps

- [x] **Step 1: Baseline.** Run the whole suite and `npm run build` on the unchanged code and record the results. Check that the command in `unit-test-instructions.md` starts once its files exist.
- [x] **Step 2: Consent storage.** `src/analytics/consent.ts`: read and save the choice as described in "Saved data", with errors logged and never thrown. (FR1.3, NFR2)
- [x] **Step 3: Consent storage tests.** `src/analytics/consent.test.ts`: saved and read back with its date, unreadable data, blocked storage. (FR1.3)
- [x] **Step 4: Counting.** `src/analytics/analytics.ts`: decides whether counting is available (host and ID), starts the tag once after consent, sends an event by name only from a fixed list (`card_typed`, `card_scanned`, `match_started`, `bingo`), and stops on refusal: sets Google's `ga-disable-<ID>` switch, sends consent `'denied'`, and deletes the `_ga` cookies. Accepting again in the same visit turns the switch off without counting the visit twice. A script that fails to load is logged with `console.warn` and changes nothing else. Nothing here may throw into the app. (FR1.2, FR1.4, FR2.1-FR2.5, NFR1)
- [x] **Step 5: Counting tests.** `src/analytics/analytics.test.ts`: no script and no cookie before consent or after refusal; one script with the settings above after consent, and in the right order; events by name only and only after consent; wrong host, missing or malformed ID; withdrawal stops events and deletes cookies; blocked script. No test contacts Google. (FR1.2, FR1.4, FR2.1-FR2.5, NFR1)
- [x] **Step 6: Banner and privacy page.** `src/components/ConsentBanner.tsx`: a labelled region with one or two sentences, a "Privacy" link-button, and "Refuse" and "Accept" with the same size and style. `src/components/PrivacyPage.tsx`: a heading that takes focus, the content FR3.1 lists, the current choice announced in a `role="status"` area, the same two buttons, a link to `https://policies.google.com/technologies/partner-sites` that opens in a new tab with `rel="noopener noreferrer"`, and "Back". Text matches what the code does: `_ga` and `_ga_<ID>` cookies, kept up to 1 year; a refusal deletes them. All controls have a `data-testid` and are at least 44 px high. (FR1.1, FR1.4, FR3.1, NFR3)
- [x] **Step 7: App.** Show the banner at the top of the match screen until a choice is made; a "Privacy" button in a footer of that screen; a `privacy` view that returns focus on "Back". After a choice in the banner, move focus to a sensible place, because the button is gone. Count `card_typed` or `card_scanned` only when a new card is really saved (after the "start new match" question, when it is asked), and `match_started` and `bingo` as decided above. A match already in progress or won when the app opens is not counted again. (FR1.1, FR1.5, FR2.2, FR2.3, FR3.1, NFR4)
- [x] **Step 8: Screen tests.** `src/App.test.tsx`, `src/components/ConsentBanner.test.tsx`, `src/components/PrivacyPage.test.tsx`, `src/components/CardEditor.test.tsx`: the banner shows, a choice hides it and a reload keeps it hidden; the app works with the banner open; the choice can be changed on the privacy page; each of the four counts, once, and not for edits, cancelled saves or a re-typed number; no banner or privacy link when counting is unavailable. Update the existing `onSave` expectation for its new argument. (FR1.1, FR1.3-FR1.5, FR2.2-FR2.4, FR3.1)
- [x] **Step 9: Configuration and README.** `.env.production` with a comment and an empty `VITE_GA_MEASUREMENT_ID=`; its type in `src/vite-env.d.ts`; the comment in `vite.config.ts`. In `README.md`, under "Good to know", say in one item that the app asks before counting visits and feature use with Google Analytics, that nothing is sent without "Accept", that cards and pictures are never sent, and where to change the choice. (FR2.4, FR3.2)
- [x] **Step 10: Whole suite and build.** Run every test, the type check and `npm run build`. Then build once with `VITE_GA_MEASUREMENT_ID=G-TEST123` set for that command only, into `dist-check/`, confirm the ID is in the output, and delete `dist-check/`. Finish with a normal `npm run build` and confirm that no ID is in it.

## Notes for the build

- No new package. `.github/`, `.gitignore`, `.gitattributes`, `.mcp.json`, `.claude/` and `aidlc/` stay as they are, except for ticking the boxes in this plan.
- Never open the app on the live address with a real ID while building or testing: it would count as a visit.
- English texts in the app's plain style. Keep them in the components; translating is separate work.
- Requirement IDs restart with each piece of work. Group the new tests under "analytics" so their IDs are not confused with earlier ones.
- `scan-check.mjs` from earlier work expects requests only to the app's own site. That stays true for a visitor who has not accepted, so it needs no change.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
