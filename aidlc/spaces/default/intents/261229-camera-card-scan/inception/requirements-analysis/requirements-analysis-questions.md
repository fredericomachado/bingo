# Requirements Analysis Questions

Already settled by your request, the first version and the current code: the numbers read by the camera go into the existing card editor, where every square can be changed before saving. Typing a card by hand stays available, and a card still needs 24 valid numbers to be saved.

## Q1. [Product owner] Where may the photo be read?

Today the app sends nothing to any server. Reading on the phone keeps that, but is less accurate on poor photos. An online service usually reads better, but needs a server, an account and running costs.

A. On the phone only: the photo never leaves it, it is free, and the first scan downloads a few megabytes of reading software
B. By an online service: the photo is sent over the internet, with a server to run and a cost per photo
X. Other (please specify)

[Answer]: X. We should be able to recognize de numbers from a card to use them so the user don't need to type. I don't need to store the photo anywhere.

## Q2. [Product owner] What do your paper cards look like?

This decides how hard the numbers are to read and what the reader must be tested against.

A. Printed numbers, one card on each sheet
B. Printed numbers, several cards on the same sheet
C. Handwritten numbers
D. A mix of printed and handwritten cards
X. Other (please specify)

[Answer]: X. Same as we have now

## Q3. [Product owner] How do you want to take the picture?

This decides what you see when you tap the scan button.

A. The phone's own camera app opens, I take one photo, and I can also pick a photo I already have
B. A live camera view inside the app with a 5x5 frame to line the card up, which helps it find the squares
C. Both: the live view with a frame, and picking an existing photo
X. Other (please specify)

[Answer]: B

## Q4. [Product owner] How should the app show numbers it could not read, or is unsure about?

A misread number that still fits its column (for example 3 instead of 8) cannot be caught by the app's checks, so you need to compare the squares with the card.

A. Leave unreadable squares empty, highlight the unsure ones, and show the photo above the squares so I can compare
B. Leave unreadable squares empty and highlight the unsure ones, without the photo
C. Just fill in the best guess everywhere, and I check them all
X. Other (please specify)

[Answer]: X. Best guess but showing yellow to user make sure the number is right

## Q5. [Product owner] Should the photo be read on the phone, or by an online service?

You said the photo does not need to be stored (Q1). Either way it can be thrown away after reading; this decides whether it leaves the phone at all.

A. On the phone: nothing is sent, no cost, but more numbers may need correcting
B. By an online service: usually fewer mistakes, but it needs a server to run and has a cost per photo
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] Are the numbers on your paper cards printed or handwritten?

You said the cards are the same as now (Q2), which settles the layout: 5x5, free centre, B-I-N-G-O columns. Handwriting is much harder to read than print.

A. Printed
B. Handwritten
C. Both
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] Which squares should be yellow after a scan?

You asked for the best guess, shown in yellow, so you make sure the number is right (Q4). The reader can be wrong even when it seems sure.

A. Only the squares the app is unsure about
B. Every square filled by the camera, until I change it or save the card
X. Other (please specify)

[Answer]: A
