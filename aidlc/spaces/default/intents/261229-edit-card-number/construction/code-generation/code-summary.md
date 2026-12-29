# Code Summary: Editable Card Number and README

## Files

| File | Change |
|---|---|
| `src/domain/match.ts` | Card number check (1 to 999999, not taken); `addCard` and `editCard` accept the typed number; a number-only change keeps the match |
| `src/domain/types.ts` | Comment on `nextCardId` |
| `src/components/CardEditor.tsx` | "Card number" field and its error; `onSave` also passes the number; hint text says a scan keeps the card number |
| `src/App.tsx` | Passes the number on; asks only when a match would be cleared; shorter delete message |
| `README.md` | New guide for people who use the app |
| `src/domain/match.test.ts`, `src/storage/storage.test.ts`, `src/components/CardEditor.test.tsx`, `src/App.test.tsx` | New tests |

## Key decisions

- The card number stays `Card.id`, so the saved format does not change.
- A refusal can carry `cardIdProblem` beside the wrong squares. It is never saved.
- The next suggested number is always higher than every number used so far.

## Tests

| | Before | After |
|---|---|---|
| Whole suite | 112 passed | 139 passed |
| `npm run build` (with type check) | Passed | Passed |

27 new test cases, more than the 10 planned because the wrong values are checked one by one. None failed or was skipped.

Not covered by an automated test: the README (FR2.1 to FR2.3), read against the code; and the field's look and keypad on a real phone.

## Deviations from the plan

- `src/styles.css` did not need a change.
- The hint text in the form was reworded, because "replaces every number" would now be misleading.
- The form, the app, their tests and the README were written together and checked in one run, instead of step by step.

## Known limits

- After a card gets number 999999, the app suggests 1000000, which it refuses with the range message. Typing any free number works.
- While a new card's number is being typed, the form's title keeps the suggested number.
