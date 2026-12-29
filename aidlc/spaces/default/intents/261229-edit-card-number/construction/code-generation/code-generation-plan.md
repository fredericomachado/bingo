# Code Generation Plan: Editable Card Number and README

## Summary

- Builds: a "Card number" field in the card form, with its checks, and a README for people who use the app
- Touches: `src/domain/match.ts`, `src/domain/types.ts` (comment), `src/components/CardEditor.tsx`, `src/App.tsx`, `src/styles.css`, their tests, and `README.md` (new)
- Tests: about 10 new unit and component tests, run with Vitest

## Design decisions

- **The card number stays `Card.id`.** No field is added and the saved format does not change, so saved cards load as before (NFR1). Alternative rejected: a separate label beside a hidden ID, which needs a new saved field and lets two cards look the same.
- **The domain checks the number.** `addCard` and `editCard` take the wanted number as an optional last argument; without it they work as today. `null` (empty) and `NaN` (not a whole number) are refused like any other wrong value.
- **All problems at once.** A wrong card number and wrong squares are reported by the same Save.
- **`nextCardId` still only grows**: after a save it is the higher of its old value and the card's number plus one. Storage already requires it to be higher than every card number.
- **A number-only change keeps the match.** `App` asks before discarding a BINGO only when the change really clears the drawn numbers.
- **Cards keep their place in the list** when their number changes.

No user stories exist in this plan, so steps map to requirement IDs.

## Files changed in existing code

| File | Change | Impact |
|---|---|---|
| `src/domain/match.ts` | Number check; optional argument in `addCard` and `editCard` | Medium: used by `App` and tests; existing calls keep working |
| `src/domain/types.ts` | Comment on `nextCardId`: a deleted number is never suggested, but can be typed | Low |
| `src/components/CardEditor.tsx` | New field; `onSave` also passes the number | Medium: used only by `App` |
| `src/App.tsx` | Pass the number on; ask only when a match would be cleared; delete message | Medium |
| `src/styles.css` | Layout of the field, only if the existing styles do not cover it | Low |

Undo: revert the change. Cards renumbered in the meantime still load, because the saved format is the same.

## Steps

- [x] **Step 1: Baseline.** Run the whole existing suite and `npm run build` on the unchanged code, and record the results for the code summary. Check that the command in `unit-test-instructions.md` starts.
- [x] **Step 2: Card number rules.** In `src/domain/match.ts`, add the 1 to 999999 limit as a named constant and a check that refuses an empty, non-whole or out-of-range number, and a number another card has, naming it. Use it in `addCard` and `editCard`; report the number's problem beside any wrong squares. Keep the card's place in the list and raise `nextCardId` when needed. A change of number only keeps `drawn`; a save that changes nothing returns the same state. The lock during a match stays. Correct the comment in `src/domain/types.ts`. (FR1.1-FR1.7)
- [x] **Step 3: Rule tests.** `src/domain/match.test.ts`: renumber, taken number, wrong values, own number for a new card, a deleted card's number typed again, next suggestion, match kept after a BINGO, refusal while playing. (FR1.1-FR1.7)
- [x] **Step 4: Saved data test.** `src/storage/storage.test.ts`: data as the live version saves it loads unchanged, and a renumbered card survives save and load. (NFR1)
- [x] **Step 5: Card form.** In `src/components/CardEditor.tsx`, add a labelled "Card number" text field above the squares, with `inputMode="numeric"`, filled with `cardId`, `data-testid="card-editor-number-input"`. A wrong number marks the field with `aria-invalid`, points to the message, and shows it in the existing `role="alert"` area. Scanning keeps what was typed in it. Fit the refusal text to the case where only the number is wrong. (FR1.1-FR1.4, NFR2)
- [x] **Step 6: App.** In `src/App.tsx`, pass the number to the rules, return focus to the card under its new number, ask before a save only when it would clear the match, and name the typed number in the "Add card" question. The delete question no longer says the number is never used again. (FR1.1, FR1.2, FR1.5)
- [x] **Step 7: Screen tests.** `src/App.test.tsx` and `src/components/CardEditor.test.tsx`: change a number and see it in the list, the form's title and the BINGO message; a taken number is refused with the entries kept; a new card with its own number; a number-only change after a BINGO asks nothing and keeps it; the field's label, keypad and error description. Update the existing `onSave` expectation for its new argument. (FR1.1-FR1.5, NFR2)
- [x] **Step 8: README.** `README.md` in plain English for people who use the app: what it does and its address, `https://fredericomachado.github.io/bingo/`; how to add a card by scanning or typing, change a card and its number, choose how to win, play, and start a new match; the limits (5x5 with a free centre, 1 to 75, one phone's browser only, printed numbers for scanning). Use the exact button names of the app, and check every statement against the code. No developer sections. (FR2.1-FR2.3)
- [x] **Step 9: Whole suite and build.** Run every test, the type check and `npm run build`; compare with the baseline.

## Notes for the build

- No new package. `.gitignore`, `.gitattributes`, `.mcp.json`, `.claude/`, `.github/` and `aidlc/` stay as they are, except for ticking the boxes in this plan.
- Existing tests keep their meaning; only the `onSave` expectation in `CardEditor.test.tsx` changes, because the callback has a new argument.
- Requirement IDs restart with each piece of work. Group the new tests under "card number" so their IDs are not confused with earlier ones.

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
