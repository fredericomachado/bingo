# Build and Test Summary: Scan a Card with the Camera

The build and every check that was run passed. Scanning has not been tried on a phone or with a real paper card.

## Tests

- 112 unit and component tests, 44 of them new. The Minimal strategy asks for no more test types.
- 34 checks in real Chrome were added, because the camera, page width and downloads cannot be tested in jsdom.
- The first version's 33 browser checks still pass.
- No line-coverage floor applies.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR5 | `requirements.md` | Picture never sent or stored; camera off afterwards | Only downloads from the app's own site; only cards stored; camera off | `scan-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR6 | `requirements.md` | Reading files from the app's own site, only on the first scan | None loaded on opening; all from the app's own site | `scan-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR7 (test pictures) | `requirements.md` | At least 22 of 24 right | 24 of 24 on all four generated pictures | `reader.test.ts`, `scan-check.mjs` | build-and-test | Met |
| NFR7 (your cards) | `requirements.md` | At least 22 of 24 right on the user's own cards | Not run: no real card here | None | build-and-test | Unverified |
| NFR8 | `requirements.md` | Numbers within 10 seconds on a recent phone | 0.4 seconds at most on this Mac; not run on a phone | `scan-check.mjs`, desktop Chrome 159 | build-and-test | Unverified |
| NFR9 (size) | `requirements.md` | No sideways scroll at 360 px, buttons at least 44 px high | Met on all four screens measured | `scan-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR9 (iPhone and Android) | `requirements.md` | Scanning works in current Safari on iPhone and Chrome on Android | Not run | None | build-and-test | Unverified |
| Tests | Testing Contract | At least one test per requirement, existing tests still pass | 112 of 112 pass | `test-results.md` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready.
- **Deployment:** ready to publish as static files. The three unverified targets need a phone, a real card and the HTTPS site, so they can only be checked once the feature is published.

## Known limits

- A wrong number can look sure. The message asks the person to compare the rest with the card.
- Reading gets worse when the frame is off by about 15% of a square, and the frame suits square cards, not oblong ones.
