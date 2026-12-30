# Code Generation Plan: App in Four Languages

## Summary

- Builds: the whole app in English, Brazilian Portuguese, Spanish and French, with a language menu at the bottom of the main screen
- Touches: `src/i18n/` (new), `src/components/LanguageMenu.tsx` (new), every screen in `src/components/`, `src/App.tsx`, `src/main.tsx`, `src/domain/`, `src/storage/storage.ts`, `src/styles.css`, their tests, and `README.md`
- Tests: about 15 new unit and component tests, run with Vitest

## Design decisions

- **No translation library.** Each language is one typed file of texts and small functions, all in the app. Every file must match the English one, so a missing text fails the type check and the build (NFR3). Alternative rejected: `i18next` or `react-intl`, which add a package and more to download for about 100 texts.
- **All four languages are in the main download.** They are small, and the switch then works at once and offline (FR1.4). Alternative rejected: loading each language when chosen.
- **The rules return codes, not sentences.** `src/domain/` and `src/storage/` say what is wrong with a code and its values, and the screens turn that into text. A message already showing therefore follows a language change (FR1.4), and the rules stay free of text. Alternative rejected: passing the language into the rules.
- **Whole sentences, never joined pieces.** Word order, plurals and agreement differ by language, and French puts a space before a colon. Each count or list is a function in each language's file (FR2.4).
- **Wrong squares are grouped by problem code and column,** not by the shown text, so two problems with the same translation stay apart.
- **The language reaches the screens through a React context** whose default is English, so a component test needs no setup.

## Saved data

One new `localStorage` entry, `bingo-cards:language:v1`, holding `en`, `pt-BR`, `es` or `fr`. FR1.5 asks for it. It is written only when the person chooses, and is separate from the cards, so their format does not change (NFR1). Any other value counts as "not chosen". If saving fails, the language still changes until the app is closed (NFR4).

No user stories exist in this plan, so steps map to requirement IDs.

## Visit analytics comes first

`261229-visit-analytics` is changing `App.tsx`, `CardEditor.tsx`, `main.tsx`, `styles.css`, `vite.config.ts` and `README.md` in this same folder. This build starts from its finished code, never beside it. Its banner and privacy page are then translated here like every other text (requirements, A3). Its event names, consent choice and Google settings do not change.

## Files changed in existing code

| File | Change | Impact |
|---|---|---|
| `src/domain/match.ts`, `rules.ts`, `card.ts` | Codes in place of sentences; labels and square names move to the language files | Medium: every caller changes with them |
| `src/storage/storage.ts` | Load and save problems become codes; saved format unchanged | Medium |
| `src/components/*.tsx`, `src/App.tsx` | Text comes from the language files; questions and problems kept as codes | Medium |
| `src/main.tsx` | Wraps the app in the language provider | Low |
| `src/styles.css` | Language menu; room for longer words | Low |
| `README.md` | Languages and how to change them (FR3.1 asks for it) | Low |

Undo: revert the change. Cards are unaffected, and the saved language is ignored.

## Steps

- [x] **Step 1: Baseline.** Run the whole suite and `npm run build` on the code as it is then, and record the results. List every text people see or hear, starting from "Visible Text" in `aidlc/spaces/default/codekb/bingo/code-structure.md` and adding what visit analytics brought.
- [x] **Step 2: Language choice.** `src/i18n/language.ts`: the four languages and their own names; pick the first match from the browser's list by its main language, any region, otherwise English; read and save the choice, with errors logged and never thrown. (FR1.1, FR1.2, FR1.5, NFR1, NFR4)
- [x] **Step 3: Language choice tests.** `src/i18n/language.test.ts`: `es-MX` gives Spanish, `pt-PT` gives Brazilian Portuguese, a list whose first entry is not offered, no match, an empty list; a saved choice beats the phone's language; a damaged value; blocked storage. (FR1.2, FR1.5, NFR1, NFR4)
- [x] **Step 4: Texts.** `src/i18n/en.ts` with today's English wording unchanged and its type, then `pt-BR.ts`, `es.ts` and `fr.ts`. Address the person the same way throughout each language: "você", "tú", "vous". Spanish and French stay neutral between countries. "BINGO" and B, I, N, G, O are not translated. Keep button labels short, and use the exact button name wherever a sentence mentions one. (FR2.1, FR2.2, FR2.4, FR2.5)
- [x] **Step 5: Text tests.** `src/i18n/messages.test.ts`: all languages have the same keys and no empty text; every entry that takes values shows them; counts of 1 and more; lists of two and three winners; no text is the same as the English one except a short, named list such as "BINGO". (NFR3, FR2.4, FR2.5)
- [x] **Step 6: Rules and storage.** Replace sentences with codes in `src/domain/` and `src/storage/storage.ts`. No rule and no saved data changes. (FR1.4, FR2.1, NFR1)
- [x] **Step 7: Rule and storage tests.** Update the assertions on English sentences to the codes. Keep what each test proves, and leave the tests for data saved by the live version as they are. (NFR1)
- [x] **Step 8: Provider and menu.** `src/i18n/LanguageProvider.tsx` gives the screens the language, its texts and the way to change it, and sets the page's `lang` and title before the first screen is shown. `src/components/LanguageMenu.tsx`: a labelled `<select>`, `data-testid="language-menu-select"`, at least 44 px high, each language named in itself with its own `lang`. Show it at the bottom of the main screen only. (FR1.3, FR1.4, FR2.2, FR2.3, NFR5)
- [x] **Step 9: Screens.** Move every text in `src/App.tsx` and `src/components/` to the language files, screen reader texts included. Keep problems and questions as codes in state. Anything built when a file loads, such as the ways to win, is built when shown. (FR1.4, FR2.1, FR2.2)
- [x] **Step 10: Room for longer words.** In `src/styles.css`, let labels wrap and buttons in the card tiles stack when they do not fit, so nothing is cut off at 360 px in any language. (NFR2)
- [x] **Step 11: Screen tests.** `src/App.test.tsx` and `src/components/LanguageMenu.test.tsx`: the app opens in the phone's language; choosing another changes the text, page title, `lang` and a message already showing, and keeps cards and drawn numbers; the choice survives a reload; the menu is on the main screen only and works with the keyboard; a refused card and a BINGO with two winners read correctly in another language. Existing tests keep running in English. (FR1.1-FR1.5, FR2.1-FR2.4, NFR5)
- [x] **Step 12: README.** One item in `README.md`: the four languages, that the app follows the phone's language, and where to change it. (FR3.1)
- [x] **Step 13: Whole suite and build.** Run every test, the type check and `npm run build`; compare with the baseline. Search the source for text left outside the language files.

## Notes for the build

- No new package. `index.html` stays in English: its title and `lang` are replaced as soon as the app starts, and its no-JavaScript message cannot be translated.
- Log messages for developers stay in English.
- `.github/`, `.gitignore`, `.gitattributes`, `.mcp.json`, `.claude/` and `aidlc/` stay as they are, except for ticking the boxes in this plan.
- Requirement IDs restart with each piece of work. Group the new tests under "languages" so their IDs are not confused with earlier ones.
- NFR2 is measured in a real browser in Build and Test, in all four languages. jsdom has no layout.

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
