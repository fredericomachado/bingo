# Business Overview

## Purpose

Bingo Cards is a phone-first web app for one person who follows several paper bingo cards at once. They copy each card into the app, type the numbers as they are drawn, and the app says which cards have won.

## Domain Terms

| Term | Meaning in the code |
|---|---|
| Card | 24 numbers around a free centre, in a 5x5 grid with columns B, I, N, G, O |
| Card ID | Sequential number from 1; never reused after a card is deleted |
| Square | A position on the card, 0 to 24, row by row from the top left; 12 is the free centre |
| Way to win (rule) | The one rule in force: a line, full card, a ready-made shape, a drawn shape, or a number of hits |
| Drawn number | A number from 1 to 75 entered in the current match |
| Match | `ready` (nothing entered), `playing` (numbers entered, no winner), `finished` (at least one winner) |

## Key Functionality

1. **Keep cards**: add, edit and delete cards. All 24 numbers are typed by hand; the editor's hint reads "Type the 24 numbers as they are on the paper card."
2. **Choose how to win**: horizontal, vertical, diagonal, full card, six shapes, a drawn shape, or 1 to 24 hits.
3. **Play a match**: enter drawn numbers, remove mistaken ones, see every winning card first with its winning squares highlighted.
4. **Start a new match**: clears the drawn numbers, keeps the cards and the rule.
5. **Keep everything on the phone**: data survives a reload; there is no account, server or sharing between devices.

## Business Rules

- **Card numbers**: every square except the centre needs a whole number within its column's range (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75), with no repeats. A card that breaks a rule is not saved and does not use up an ID.
- **Lock**: cards and the way to win cannot change while a match is `playing`.
- **Change after a BINGO**: saving a changed card, a new card or a new rule starts a new match, after a confirmation. A change that changes nothing keeps the match.
- **Free centre**: counts for lines, shapes and full card, but not as a hit.
- **End of match**: no more numbers after a BINGO; removing a number can reopen the match.

## Users

One role: the person holding the phone. There is no sign-in or permission model.

## Not Present Today

Cards cannot be read from a camera, photo or file, imported, or exported. See [component-inventory.md](component-inventory.md) for where each function lives.
