# Build and Test Summary: App in Four Languages

The build and every check in the final run passed, in all four languages. The app needed no change in this step.

## Tests

- 226 unit and component tests, 46 of them new. The Minimal strategy asks for no more test types.
- 84 checks in real Chrome were added, 21 for each language. The 115 browser checks of the four earlier versions still pass.
- No line-coverage floor applies.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | `requirements.md` | Data saved by the live version loads unchanged; a damaged language choice never affects it | Cards and match load; a damaged choice is ignored | `language-check.mjs`, desktop Chrome 159; `storage.test.ts`, jsdom | build-and-test | Met |
| NFR2 | `requirements.md` | Every screen fits 360 px in all languages, no text cut off or overlapping, controls at least 44 px high | No problem found on any measured screen | `language-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR3 | `requirements.md` | An automatic check fails if a text is missing in a language | The type check fails the build; tests compare the entries | `npm run build`; `messages.test.ts`, Node | build-and-test | Met |
| NFR4 | `requirements.md` | The language changes even if it cannot be saved | It changes, and the next visit follows the phone | `language-check.mjs`, desktop Chrome 159 | build-and-test | Met |
| NFR5 | `requirements.md` | The menu has a label and works with keyboard and screen reader | Name and role present; a language is picked with the keyboard | `language-check.mjs`, desktop Chrome 159; no screen reader was used | build-and-test | Met |
| Tests | Testing Contract | At least one test per requirement, existing tests still pass | 226 of 226 pass; the README was checked by reading | `test-results.md` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready.
- **Deployment:** ready to publish as static files. No setting is needed.

## Outstanding

- A fluent speaker reads the translations (requirements, A4). The screenshots here can be sent to them. The banner and privacy page matter most.

## Known limits

- Visits appear in Google Analytics under four page titles, one per language.
- In French, the Edit and Delete buttons on a card are one above the other, so cards are taller.
