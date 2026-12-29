# Build and Test Summary: Bingo Cards

The build and every check that was run passed. Safari on iPhone and a real Android phone have not been checked.

## Tests

- 68 unit and component tests in jsdom, a simulated browser. The Minimal strategy asks for no more test types.
- 33 checks in real Chrome were added, because page width, button height and drawing speed cannot be measured in jsdom.
- No line-coverage floor applies.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 (size) | `requirements.md` | No sideways scroll at 360 px, buttons at least 44 px high | Met on all seven screens or states measured | `browser-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR1 (Android) | `requirements.md` | Usable in current Chrome on Android | Not run on a phone; desktop Chrome at phone size passes | None on a real device | build-and-test | Unverified |
| NFR1 (iPhone) | `requirements.md` | Usable in current Safari on iPhone | Not run | None | build-and-test | Unverified |
| NFR2 | `requirements.md` | Data kept after reload and reopening; failed saves are reported | Kept in Chrome; failed saves are reported in jsdom | `browser-check.mjs`, `storage.test.ts`, `App.test.tsx` | build-and-test | Met |
| NFR3 | `requirements.md` | 200 cards, result within 1 second | 190 ms at most, processor slowed 4 times | `browser-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR4 | `requirements.md` | No data sent to a server | Only the app's own files were requested | `browser-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| Tests | Testing Contract | At least one test per requirement, all passing | 68 of 68 pass; NFR1 and NFR4 are covered by the browser check | `test-results.md` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready.
- **Deployment:** ready to host as static files. Open it once on a real iPhone and a real Android phone before relying on it.

## Known limits

- With the app open in two tabs, the last tab to save wins.
- Clearing the browser's data deletes the cards. Safari may also delete the saved data of a site that has not been opened for a while.
- `.gitignore` does not list `node_modules/` or `dist/`.
