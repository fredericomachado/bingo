# Business Overview

## Purpose

Bingo Cards is a phone-first web app for one person who follows several paper bingo cards at once. They copy each card into the app by camera or by hand, type the numbers as they are drawn, and the app says which cards have won.

The app and its README are in English only.

## Domain Terms

| Term | Meaning in the code |
|---|---|
| Card | 24 numbers around a free centre, in a 5x5 grid with columns B, I, N, G, O |
| Card number | What people see as "Card 3": a whole number from 1 to 999999, unique among the cards. The code calls it the card ID (`Card.id`). The app suggests one and the person can type another |
| Square | A position on the card, 0 to 24, row by row from the top left; 12 is the free centre. People see a name such as "B row 1" |
| Scan | Reading a paper card's 24 numbers with the phone camera; the result fills the editor and is not saved by itself |
| Unsure square | A scanned square the person should check, shown in yellow |
| Way to win (rule) | The one rule in force: a line, full card, a ready-made shape, a drawn shape, or a number of hits |
| Hit | A marked number; the free centre is not one |
| Drawn number | A number from 1 to 75 entered in the current match |
| Match | `ready` (nothing entered), `playing` (numbers entered, no winner), `finished` (at least one winner) |
| BINGO | Shown when at least one card has won |

These words come back in many messages, so each needs one fixed translation. The messages are listed in [code-structure.md](code-structure.md#visible-text).

"Visit" is not a term in the code; see [What the Owner Can See](#what-the-owner-can-see).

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
| The card number | Yes, in the same form, for new and saved cards. A scan does not change it | `src/components/CardEditor.tsx:142-154`, `src/domain/match.ts:71-138` |
| The free centre | No | `src/components/CardEditor.tsx:103-109` |
| A name or label | Does not exist | `src/domain/types.ts:5-8` |

What depends on the card number is listed in [dependencies.md](dependencies.md#change-impact).

## Business Rules

- **Squares**: every square except the centre needs a whole number within its column's range (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75), with no repeats. A card that breaks a rule is not saved.
- **Card number**: must be in range and not used by another card. The suggestion is above every number used so far. A deleted card's number is never suggested but can be typed.
- **Lock**: cards and the way to win cannot change while a match is `playing`.
- **Change after a BINGO**: a new or deleted card, changed squares or a new rule starts a new match, after a confirmation. Changing only a card's number, or nothing, keeps the match.
- **Scan**: replaces every number in the editor. Yellow squares do not prevent saving; the card rules do.
- **Free centre**: counts for lines, shapes and full card, but not as a hit.
- **End of match**: no more numbers after a BINGO; removing a number can reopen the match.

## Users

One role: the person holding the phone. There is no sign-in or permission model. The site and the repository are public, so anyone with the address can use the app.

## What the Owner Can See

Nothing about use: the app keeps no record of visits, and no part of the repo reports them. What loading the page does is in [architecture.md](architecture.md#what-loading-the-page-does).

## Privacy Promises

| Promise | Where |
|---|---|
| There is no account to create | `README.md:7` |
| Cards and the current match are saved only in the browser used | `README.md:57`; first version, NFR4 |
| The camera picture is read on the phone, and never sent or stored | `README.md:58`; card scan, NFR5 |
| The reading software comes from the app's own site, on the first scan only | Card scan, NFR6 |
| No server, account or running cost | Card scan, constraints |
| No server, account or new dependency; everything stays in the phone's browser | Card number, constraints |

Rows without a README line come only from the requirements of earlier pieces of work, so people who use the app were not told them. The README says nothing about whether visits are counted, and no screen has privacy text.

## Not Present Today

Cards cannot be read from a saved photo or file, imported, or exported. The app has no other language and no settings screen. See [component-inventory.md](component-inventory.md) for where each function lives.
