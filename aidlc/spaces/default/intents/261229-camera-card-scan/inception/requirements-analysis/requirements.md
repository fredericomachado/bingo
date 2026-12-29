# Scan a Card with the Camera: Requirements

## Intent analysis

Typing 24 numbers for every card is slow. The user wants to point the phone's camera at a paper card, have the numbers filled in, and correct any that are wrong before saving.

Sources: "request" is the original description; Q1-Q7 are the answers in `requirements-analysis-questions.md`; A1-A6 are the assumptions below. "v1" is the first version's `requirements.md` in `261229-bingo-cards`. Numbering carries on from v1 (FR1-FR5, NFR1-NFR4), whose requirements still apply.

## Functional requirements

### FR6: Scanning a card

- **FR6.1** The card editor has a "Scan card" button, for a new card and for a saved card being edited. Typing by hand works as before. (request, A1)
- **FR6.2** The button opens a live view from the phone's back camera, with a 5x5 frame to line the card up, a button to take the picture and a button to cancel. Cancel returns to the editor with its numbers unchanged. (Q3)
- **FR6.3** After the picture is taken, the app reads the printed numbers inside the frame and shows that it is working. The centre square is treated as free and is not read. (request, Q2, Q6)
- **FR6.4** The numbers read are filled into the editor's matching squares, replacing what was there. Nothing is saved until the user taps Save card. (request, A2)
- **FR6.5** If no number at all can be read, the app says so, leaves the editor's numbers unchanged, and offers to try again or type the numbers. (A3)

### FR7: Checking and correcting

- **FR7.1** Every square is filled with the app's best guess. A square with nothing readable in it stays empty. (Q4, A4)
- **FR7.2** A square is yellow when the app is unsure of it: the reader reports low confidence, the square is empty, the number is outside its column's range, or it appears more than once. Other squares are not yellow. (Q4, Q7)
- **FR7.3** The user can change any square, yellow or not. Changing a yellow square removes its yellow. (request)
- **FR7.4** A yellow square holding a valid number does not stop the card from being saved. The v1 checks still do: 24 numbers, each in its column's range, no repeats. (v1 FR1.3, A5)
- **FR7.5** Yellow is not the only sign: a message says how many squares to check and asks the user to compare the rest with the card, and screen readers announce a yellow square as needing a check. (Q4)

### FR8: When the camera cannot be used

- **FR8.1** If camera permission is refused, there is no camera, or the browser does not offer one, the app says which it is and the user can still type the numbers. (A3)
- **FR8.2** If the reading software cannot be downloaded, for example with no internet, the app says so and the user can try again or type the numbers. (A3)

## Non-functional requirements

- **NFR5** The picture is read on the phone. It is never sent anywhere or stored, and it is discarded once the numbers are read. The camera turns off when the picture is taken, on cancel, and on leaving the screen. (Q1, Q5)
- **NFR6** The reading software is served from the app's own site, not from another company's, and is downloaded only when the user first scans. Opening the app without scanning downloads none of it. (Q5, v1 NFR4)
- **NFR7** Accuracy: on a sharp, well-lit, straight picture of a printed card, at least 22 of the 24 numbers are right. This is checked with test images, and on the user's own cards before release.
- **NFR8** Once the reading software is downloaded, the numbers appear within 10 seconds of taking the picture, on a phone from the last four years.
- **NFR9** Scanning works in current Safari on iPhone and current Chrome on Android, at a width of 360 px with no sideways scrolling and buttons at least 44 px high. (v1 NFR1)

## Constraints

- The app stays a static site with no server, account or running cost. (Q5)
- Browsers allow the live camera only over HTTPS or on `localhost`, so testing on a phone needs the published site or a secure local address.
- 5x5 cards with a free centre and the B-I-N-G-O column ranges, as in v1. (Q2)

## Assumptions

| ID | Assumption | Why |
|----|------------|-----|
| A1 | Scanning is also useful when editing a saved card | It is the same screen, and a bad scan may need redoing |
| A2 | A new scan replaces every number in the editor | Mixing two scans could hide mistakes |
| A3 | Typing is always the way out when scanning fails | It already works and needs no camera or internet |
| A4 | An unreadable square is left empty, not guessed | There is no best guess to show, and an empty square cannot be mistaken for a real number |
| A5 | Saving does not require touching each yellow square | A correct guess should not need retyping |
| A6 | One scan reads one card | If a sheet holds several cards, the frame goes around one at a time |

The figures in NFR7 and NFR8 are proposed targets, not numbers you gave.

## Risks

- The reader can be sure and still wrong. If the number fits its column, such as 3 for 8, the square will not be yellow, because only unsure squares are (Q7). The message in FR7.5 is there for this case.

## Out of scope

- Handwritten numbers
- Picking an existing photo
- Keeping the photo, or showing it beside the squares
- Reading several cards in one picture
- Taking the picture automatically, without the button
- Scanning drawn numbers during a match

## Open questions

- How well it reads your own cards. No photo of one was available, so this must be tried on a real card before release.
