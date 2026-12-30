# Build and Test Summary: Visit Analytics

The build and every check in the final run passed. Whether Google receives the counts is not known yet: that needs a real measurement ID.

## Tests

- 180 unit and component tests, 41 of them new. The Minimal strategy asks for no more test types.
- 31 checks in real Chrome were added for the banner, the privacy page and the counting. The 84 browser checks of the three earlier versions still pass.
- No line-coverage floor applies.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | `requirements.md` | With Google blocked, the app works and shows no error | A match goes on, no message | `visit-check.mjs`, desktop Chrome 159; `analytics.test.ts`, jsdom | build-and-test | Met |
| NFR2 | `requirements.md` | Data saved by the live version loads unchanged | Cards and match load, no problem message | `visit-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR3 | `requirements.md` | Fits 360 px, controls at least 44 px high, works with keyboard and screen reader | 360 px, none under 44 px, Tab and Enter work, names and roles present | `visit-check.mjs`, desktop Chrome 159; no screen reader was used | build-and-test | Met |
| NFR4 | `requirements.md` | The banner hides neither the BINGO message nor the "Enter" button | Both on the first screen at 360 x 740 px, below the banner | `visit-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| Tests | Testing Contract | At least one test per requirement, existing tests still pass | 180 of 180 pass; the README was checked by reading | `test-results.md` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready.
- **Deployment:** ready to publish as static files. Counting starts only once `.env.production` has a measurement ID.

## Outstanding

- The owner creates the Google Analytics property, turns "Enhanced measurement" off and provides the measurement ID.
- After publishing with the ID, check in Google Analytics that a visit arrives, and in the browser that the cookies are the two the privacy page names.

## Known limits

- On a screen shorter than about 520 px, the banner pushes the number field below the first screen until the visitor chooses.
- The limits in `code-summary.md` still apply.
