# Smoke Test Results

All checks passed on the live app on 2026-12-29, in headless Chrome 159 on a Mac at 360 px wide: 17 of 17 for card numbers and 22 of 22 for card scanning.

To repeat, from the project folder:

```
node aidlc/spaces/default/intents/261229-edit-card-number/construction/build-and-test/card-number-check.mjs https://fredericomachado.github.io
node aidlc/spaces/default/intents/261229-camera-card-scan/construction/build-and-test/scan-check.mjs https://fredericomachado.github.io
```

| Checked on the live app | Result |
|---|---|
| Cards saved by the earlier version load | Passed |
| Card 3 becomes card 27 with the same squares, also after a reload | Passed |
| A number another card has is refused, and nothing is saved | Passed |
| Empty, 0, 1000000, 2.5 and "abc" are refused | Passed |
| A new card can be given a number, and the next suggestion is higher than every number | Passed |
| After a BINGO, changing only the number keeps the match; changing a square still asks first | Passed |
| Cards are locked during a match | Passed |
| The field fits 360 px and is at least 48 px high | Passed |
| Scanning still reads the three test cards, 24 of 24 numbers each | Passed |

## Not checked

- A real phone or a screen reader.
