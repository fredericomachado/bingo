# Code Summary: Visit Analytics

The app can ask visitors for consent and then count visits and four actions with Google Analytics. It stays off until a measurement ID is put in `.env.production`.

## Results

| | Before | After |
|---|---|---|
| Tests | 139 passed, 11 files | 180 passed, 15 files |
| Type check and `npm run build` | OK, main script 253.61 kB | OK, main script 260.31 kB |

A build with the made-up ID `G-TEST123` contained it. The final build contains no ID. No test or check contacted Google.

## Files

| File | Change |
|---|---|
| `src/analytics/consent.ts` (new) | Reads and saves the choice and its date |
| `src/analytics/analytics.ts` (new) | Decides whether counting is available; starts, stops and counts |
| `src/components/ConsentBanner.tsx` (new) | The banner |
| `src/components/PrivacyPage.tsx` (new) | The privacy page |
| `.env.production` (new) | The measurement ID, empty for now |
| `src/vite-env.d.ts` (new) | Type of that setting |
| `src/App.tsx` | Banner, privacy screen and link, the four counts |
| `src/components/CardEditor.tsx` | Tells `App` whether a card was scanned |
| `src/styles.css`, `vite.config.ts` | Styles; a comment |
| `README.md` | One item under "Good to know" |

Tests: four new files, and additions to `src/App.test.tsx` and `src/components/CardEditor.test.tsx`. The existing `onSave` expectations have the new argument.

## Decisions made while building

- `App` starts and stops counting from the current choice, so `src/main.tsx` did not change.
- A refusal that cannot be saved removes an earlier "accepted".
- Only this app's two Google cookies are deleted, not others on the same `github.io` address.

## Differences from the plan

- Added: a choice made in one open tab also applies in the others. Otherwise a second tab would keep counting after a refusal (FR1.4). Nothing more is saved.
- 41 new tests instead of about 20.

## Limits

- Removing a number after a BINGO, reloading the app and typing it again counts the BINGO twice.
- Removing every entered number by hand counts as a correction, so the next match is not counted. "New match" is.
- Accepting halfway through a match does not count that match's start.
- Google's "Enhanced measurement" setting can send extra events, such as clicks on outside links. The code cannot turn it off; the owner does that in Google Analytics.
- The privacy page names no owner or contact.

## Not tested here

- The page in a real browser: size, layout and what is really requested. Build and Test does this.
- Google receiving the data, and its cookies and off switch. This needs a real measurement ID.
- A screen reader or a real phone.
