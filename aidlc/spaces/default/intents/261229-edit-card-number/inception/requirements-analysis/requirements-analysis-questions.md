# Requirements Analysis Questions

Already settled by your request, the earlier work and the current code: the project gets a README, and there is none today. The app gives each card its number, starting at 1 ("Card 3"). The 24 numbers in a card's squares can already be changed with the card's "Edit" button, except while a match is in progress.

## Q1. [Product owner] Which card number do you want to edit?

Today you can change the numbers in the squares, but not the number that names the card. This decides what gets built.

A. The number that names the card, for example changing "Card 3" to "Card 27" to match the paper card
B. The numbers in the squares: today's "Edit" button is missing something or is hard to use (say what)
C. Both
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] If you give a card a number that another card already has, what should happen?

This matters only if you want to change the number that names the card. The BINGO message names the winning cards by that number, so two cards with the same number could not be told apart.

A. Refuse it, and say which number is taken
B. Swap the numbers of the two cards
C. Allow it
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] Who is the README for?

The repository is public. This decides what the README explains.

A. Both: first what the app does and how to use it, then how to run, test and publish it
B. People who use the app: what it does and how to use it
C. Developers: how to run, test and publish it
X. Other (please specify)

[Answer]: B
