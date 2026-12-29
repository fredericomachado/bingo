# Business Overview

## Purpose

Bingo Cards is a phone-first web app for one person who follows several paper bingo cards at once. They copy each card into the app by camera or by hand, type the numbers as they are drawn, and the app says which cards have won.

## Domain Terms

| Term | Meaning in the code |
|---|---|
| Card | 24 numbers around a free centre, in a 5x5 grid with columns B, I, N, G, O |
| Card ID | Sequential number from 1, shown as "Card 3"; given by the app and never reused after a card is deleted |
| Square | A position on the card, 0 to 24, row by row from the top left; 12 is the free centre |
| Scan | Reading a paper card's 24 numbers with the phone camera; the result fills the editor and is not saved by itself |
| Unsure square | A scanned square the person should check, shown in yellow |
| Way to win (rule) | The one rule in force: a line, full card, a ready-made shape, a drawn shape, or a number of hits |
| Drawn number | A number from 1 to 75 entered in the current match |
| Match | `ready` (nothing entered), `playing` (numbers entered, no winner), `finished` (at least one winner) |

"Card number" is not a term in the code. It can mean a number in a square or the card ID; see [What Can Be Edited on a Card](#what-can-be-edited-on-a-card).

## Key Functionality

1. **Keep cards**: add, edit and delete cards. The 24 numbers are scanned with the camera or typed.
2. **Check a scan**: unsure squares are marked, and every number can be changed before saving.
3. **Choose how to win**: horizontal, vertical, diagonal, full card, six shapes, a drawn shape, or 1 to 24 hits.
4. **Play a match**: enter drawn numbers, remove mistaken ones, see every winning card first with its winning squares highlighted.
5. **Start a new match**: clears the drawn numbers, keeps the cards and the rule.
6. **Keep everything on the phone**: data survives a reload; there is no account, server or sharing between devices.

## What Can Be Edited on a Card

| Part of a card | Editable today | Where |
|---|---|---|
| The 24 numbers in its squares | Yes, with the card's "Edit" button, by typing or by a new scan. Not while a match is `playing` | `src/components/CardEditor.tsx`, `editCard` in `src/domain/match.ts` |
| The free centre | No | `src/components/CardEditor.tsx:98-104` |
| The card ID ("Card 3") | No. It is shown in the editor's title, with no input for it | Set in `addCard`, kept by `editCard` (`src/domain/match.ts:67`, `:86`) |
| A name, label or printed serial number | Does not exist | `src/domain/types.ts:5-8` |

What depends on the card ID is listed in [dependencies.md](dependencies.md#change-impact).

## Business Rules

- **Card numbers**: every square except the centre needs a whole number within its column's range (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75), with no repeats. A card that breaks a rule is not saved and does not use up an ID.
- **Lock**: cards and the way to win cannot change while a match is `playing`.
- **Change after a BINGO**: saving a changed card, a new card or a new rule starts a new match, after a confirmation. A change that changes nothing keeps the match.
- **Scan**: replaces every number in the editor. Yellow squares do not prevent saving; the card rules do.
- **Free centre**: counts for lines, shapes and full card, but not as a hit.
- **End of match**: no more numbers after a BINGO; removing a number can reopen the match.

## Users

One role: the person holding the phone. There is no sign-in or permission model.

## Not Present Today

Cards cannot be read from a saved photo or file, imported, or exported. See [component-inventory.md](component-inventory.md) for where each function lives.
