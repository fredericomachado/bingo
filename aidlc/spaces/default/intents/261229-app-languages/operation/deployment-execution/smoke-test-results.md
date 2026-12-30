# Smoke Test Results

All checks passed on the live app on 2026-12-30, in headless Chrome 159 on a Mac at 360 px wide: 84 of 84 for the four languages, 17 of 17 for card numbers and 22 of 22 for card scanning.

To repeat the language check, from the project folder:

```
node aidlc/spaces/default/intents/261229-app-languages/construction/build-and-test/language-check.mjs live
```

The card number and scanning checks expect English. They were run as copies that ask Chrome for English (`--accept-lang=en-US`).

| Checked on the live app | Result |
|---|---|
| Phones set to `en-GB`, `pt-PT`, `es-MX` and `fr-CA` each get their language | Passed |
| Changing the language works at once and is remembered | Passed |
| Cards and a match saved before still load | Passed |
| Every measured screen fits 360 px in all four languages | Passed |
| Card numbers and scanning still work | Passed |

## Not checked

- A real phone, Safari or a screen reader.
- The translations, by a fluent speaker.
- What Google Analytics receives: Google was replaced by a stand-in, so the checks are not counted as visits.
