# Requirements: Editable Card Number and README

## Intent Analysis

- **Request**: "add a readme to this project and i want to be able to edit card number"
- **Goal 1**: the number that names a card in the app can match the number on the paper card, so the BINGO message points to the right piece of paper.
- **Goal 2**: someone who finds the project can learn what the app does and how to use it.
- **Type**: enhancement of an existing app, plus documentation. Small: the card form, the card rules and one new file.

In this document, "card number" means the number that names a card ("Card 3"), not the numbers in its squares (Q1).

## Functional Requirements

### FR1: Edit a card's number

- **FR1.1**: The card form has a "Card number" field, filled with the card's current number. After a valid change is saved, the card has the new number everywhere the app shows it: the card list, the card form's title and the BINGO message. (Q1)
- **FR1.2**: The same field is in the form for a new card, filled with the number the app would give it. If it is left as it is, adding a card works as it does today. (Assumption A1)
- **FR1.3**: A number that another card has is refused. The message names the number that is taken, nothing is saved, and the entries stay in the form. (Q2)
- **FR1.4**: Only whole numbers from 1 to 999999 are accepted. An empty field or anything else is refused with a message that gives this range, and nothing is saved. (Assumption A2)
- **FR1.5**: Changing only a card's number keeps the current match, its drawn numbers and its BINGO. Changing the squares after a BINGO still asks first and starts a new match, as today. (Assumption A3)
- **FR1.6**: While a match is in progress, the card number cannot be changed, like the rest of the card. (Existing rule)
- **FR1.7**: The number the app suggests for the next new card is always higher than every number used so far. For example, after a card becomes 27, the next suggestion is at least 28. (Existing rule)

### FR2: README

- **FR2.1**: A `README.md` at the root of the project says, for people who use the app, what the app does and gives the address where it runs. (Q3)
- **FR2.2**: It explains how to: add a card by scanning or typing, change a card and its number, choose how to win, play a match, and start a new one. (Q3)
- **FR2.3**: It states the limits a user meets: 5x5 cards with a free centre and numbers 1 to 75, cards kept only in that phone's browser, and scanning meant for printed numbers. (Q3, current behaviour)

## Non-Functional Requirements

- **NFR1**: Cards, the way to win and the match saved by the version live today load unchanged after the update.
- **NFR2**: The new field follows the form's existing conventions: a visible label, a number keypad on phones, at least 48px high, and errors announced to screen readers.

## Constraints

- No server, account or new dependency; everything stays in the phone's browser.
- Two saved cards can never have the same number: the app treats such saved data as unreadable.
- The README is public, because the repository is.

## Assumptions

| ID | Assumption | Why |
|---|---|---|
| A1 | You also want to set the number while adding a card | You have the paper card in hand at that moment, and it is the same form |
| A2 | Card numbers are whole numbers up to 6 digits, without letters or leading zeros | The app already uses whole numbers; "0027" is saved as 27 |
| A3 | Changing only the number should not clear a finished match | The number does not affect who won |
| A4 | A number that belonged to a deleted card may be typed again | No card has it any more; the app still never suggests it by itself |

## Out of Scope

- Names or labels with letters.
- Reading the card number with the camera.
- Changing a card during a match in progress.
- Swapping two cards' numbers in one step.
- README sections for developers (running, testing, publishing).

## Open Questions

None.
