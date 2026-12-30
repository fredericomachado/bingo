# Smoke Test Results

All checks passed on the live app on 2026-12-30, in headless Chrome 159 on a Mac at 360 px wide: 7 of 7 for the banner and privacy page, 17 of 17 for card numbers and 22 of 22 for card scanning.

To repeat, from the project folder, after `npm run build`:

```
node aidlc/spaces/default/intents/261229-visit-analytics/operation/deployment-execution/live-check.mjs
node aidlc/spaces/default/intents/261229-edit-card-number/construction/build-and-test/card-number-check.mjs https://fredericomachado.github.io
node aidlc/spaces/default/intents/261229-camera-card-scan/construction/build-and-test/scan-check.mjs https://fredericomachado.github.io
```

| Checked on the live app | Result |
|---|---|
| A new visitor sees the banner, and it fits 360 px | Passed |
| The privacy page opens and says nothing is counted yet | Passed |
| After refusing, the banner stays away | Passed |
| Nothing is asked from outside and no cookie is set before a choice or after refusing | Passed |
| Card numbers and scanning still work | Passed |

## Not checked

- Accepting on the live app, and whether Google receives the counts.
- Google's real cookies, and that refusing later deletes them.
- Whether "Enhanced measurement" is off.
- A real phone or a screen reader.
