# Bingo Cards: Requirements

## Intent analysis

One person tracks many paper-style bingo cards on a phone. They type each card in once, choose how the match is won, then enter numbers as they are drawn. The app does the checking and says which card IDs won. Cards outlive matches, so starting again takes one tap.

Sources: "request" is the original description; Q1-Q5 are the answers in `requirements-analysis-questions.md`; A1-A6 are the assumptions below.

## Functional requirements

### FR1: Cards

- **FR1.1** The user can add any number of cards. Each new card gets the next sequential ID, starting at 1, and the ID is shown on the card. (request)
- **FR1.2** A card is a 5x5 grid with a free centre space. The user types the other 24 numbers. (request, Q1)
- **FR1.3** Each column accepts only its own range: B 1-15, I 16-30, N 31-45, G 46-60, O 61-75. A card with a missing, out-of-range or repeated number is not saved, and the app shows which squares are wrong. (Q1)
- **FR1.4** The user can edit or delete a card when no match is in progress. Deleting asks for confirmation, other cards keep their IDs, and a deleted ID is not reused. (A1, A2)

### FR2: How to win

- **FR2.1** Exactly one way to win is active per match. (Q2)
- **FR2.2** The user can choose a line: horizontal (any one row), vertical (any one column) or diagonal (either diagonal). (request)
- **FR2.3** The user can choose full card: all 24 numbers marked. (request)
- **FR2.4** The user can choose a ready-made shape: L (left column and bottom row), X (both diagonals), T (top row and middle column), plus sign (middle row and middle column), four corners, or outer frame. (request, Q5)
- **FR2.5** The user can draw a shape by tapping squares on a 5x5 grid. A drawn shape needs at least one square besides the centre. (Q5)
- **FR2.6** The user can choose a number of hits from 1 to 24. A card wins when it has at least that many marked numbers, anywhere on the card. (request)
- **FR2.7** The free centre counts as marked for lines, shapes and full card, but not as a hit. (Q1, A3)

### FR3: Playing a match

- **FR3.1** The user enters each drawn number, from 1 to 75. The app marks it on every card that has it. (request)
- **FR3.2** A number outside 1-75, or already entered in this match, is rejected with a message and changes nothing. (Q1, A4)
- **FR3.3** The numbers entered in the current match are listed on screen. (A4)
- **FR3.4** The user can remove a number entered by mistake. Marks and winners are worked out again, and if no card wins any more, the match continues. (A4)
- **FR3.5** The way to win and the cards cannot be changed between the first number entered and the end of the match. (A1)

### FR4: BINGO

- **FR4.1** After each number, the app checks every card. If a card meets the way to win, the app announces BINGO with the card's ID. (request)
- **FR4.2** If the same number makes more than one card win, the announcement lists every winning ID. (request)
- **FR4.3** A BINGO ends the match. No more numbers are accepted until a new match starts, except that FR3.4 still allows a correction. (Q3)
- **FR4.4** Each winning card can be viewed with its marked squares highlighted. (request: "check which one won", A5)

### FR5: New match

- **FR5.1** A button starts a new match. It clears the entered numbers, marks and winners, and keeps every card and its ID. (request)
- **FR5.2** A new match starts with the last match's way to win, which stays the same unless the user changes it. (request)
- **FR5.3** Starting a new match while one is in progress asks for confirmation. (A6)

## Non-functional requirements

- **NFR1** Usable in current Safari on iPhone and current Chrome on Android. At a width of 360 px, no page scrolls sideways and every button is at least 44 px high. (request)
- **NFR2** Cards, the way to win and the current match are still there after the page is reloaded or the browser is closed and reopened. If saving fails, the app says so. (request, Q4)
- **NFR3** With 200 cards, marks and any BINGO appear within 1 second of entering a number.
- **NFR4** Card and match data stays on the phone; the app sends none of it to a server. (Q4)

## Constraints

- One phone, no login and no shared data. (Q4)
- 5x5 cards only. (request)

## Assumptions

| ID | Assumption | Why |
|----|------------|-----|
| A1 | Cards and the way to win are locked during a match | Changing them midway could create or remove a winner unfairly |
| A2 | Deleted IDs are not reused | An ID written on a paper card must never point to a different card |
| A3 | The free centre is not a hit | "6 numbers" reads as six drawn numbers |
| A4 | Typing mistakes happen | Without a correction, one wrong number would spoil the match |
| A5 | Seeing the winning squares is part of checking a winner | It lets people confirm the win against the paper card |
| A6 | New match can be tapped by accident | Losing a match in progress cannot be undone |

NFR3's 200 cards and 1 second are proposed targets, not numbers you gave.

## Out of scope

- Sharing cards or matches between phones
- Drawing numbers at random
- Reading cards from a photo
- Match history
- Backup: clearing the browser's data deletes the cards

## Open questions

- Where the app will be hosted so the phone can open it. This is decided at deployment.
