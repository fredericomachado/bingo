# Requirements: Visit Analytics

## Intent Analysis

- **Request**: "add analitycs for thiis project so I can check visits"
- **Goal**: the owner can open Google Analytics and see how many people use the published app, and which of its main features they use.
- **Type**: new feature in an existing app. It touches the page, a few actions in the app, the README and the publishing setup.

A "visit" here is counted only after the visitor accepts (Q4). The numbers will therefore be lower than the real visits.

## Functional Requirements

### FR1: Ask before counting

- **FR1.1**: On the published app, a visitor who has not chosen yet sees a banner. It says that Google Analytics would count visits and feature use with cookies, links to the privacy page, and has an "Accept" and a "Refuse" button of equal size and prominence. (Q4)
- **FR1.2**: Until the visitor accepts, nothing is loaded from or sent to Google, and no analytics cookie is set. After "Refuse", this stays so. (Q4)
- **FR1.3**: The choice and its date are kept in that browser, and the banner does not come back on later visits. (Q4)
- **FR1.4**: The visitor can change the choice at any time from the privacy page. After changing to "Refuse", nothing more is sent and the analytics cookies are deleted. (Google's consent policy requires a way to withdraw)
- **FR1.5**: The app can be used fully while the banner is showing and after either choice. (Assumption A1)

### FR2: Count visits and feature use

- **FR2.1**: After "Accept", opening the app is sent to Google Analytics as one page view. On the visit where the visitor accepts, that visit is counted too. (Q1, Q2)
- **FR2.2**: After "Accept", these actions are each counted once when they happen: a card added by typing, a card added by scanning, a match started, and a BINGO. (Q2, Assumption A2)
- **FR2.3**: Card numbers, squares, drawn numbers and pictures are never sent. An action is sent as its name only. (Q2)
- **FR2.4**: Only the published app counts. Opening it on a developer's computer, in a preview or in the tests shows no banner and sends nothing. (Assumption A3)
- **FR2.5**: Google's advertising features are off: no ad cookies and no ad personalisation. (Assumption A4)

### FR3: Tell visitors

- **FR3.1**: A short privacy page, inside the app and reachable from the main screen at any time, says: that Google Analytics is used, what is counted, which cookies it sets and for how long, that cards and pictures never leave the phone, and how to change the choice. It links to Google's own explanation of how it uses the data. (Q4, Google's terms)
- **FR3.2**: The README says that visits are counted with Google Analytics only when the visitor accepts. (Q4)

## Non-Functional Requirements

- **NFR1**: If Google Analytics is blocked, fails or is offline, the app works as it does today and shows no error.
- **NFR2**: Cards, the way to win and the match saved by the version live today load unchanged after the update.
- **NFR3**: The banner and the privacy page follow the app's conventions: they fit a 360 px wide screen without sideways scroll, controls are at least 44 px high, and they work with a keyboard and a screen reader.
- **NFR4**: The banner does not hide the BINGO message or the button used to enter a drawn number on a 360 px wide screen.

## Constraints

- This replaces, for visit data only, the card number work's constraint "No server, account or new dependency; everything stays in the phone's browser". Everything about cards, matches and pictures still stays in the phone's browser.
- Google's terms require a privacy policy that names Google Analytics and its cookies. Its consent policy requires valid consent from visitors in the EEA, the UK and Switzerland.
- The owner creates the Google Analytics account and property. The code needs its measurement ID, which starts with "G-". The ID is visible to anyone who opens the app, so it is not a secret.
- No running cost.
- Translating the app is separate work that is still open (`261229-app-languages`). The new texts are in English, like the rest of the app today.

## Assumptions

| ID | Assumption | Why |
|---|---|---|
| A1 | Refusing has no downside for the visitor | Consent must be a free choice |
| A2 | The four actions in FR2.2 are the main features | They cover adding cards, both ways, and playing |
| A3 | Everyone is asked, wherever they are | Asking only some countries would need the app to guess where a visitor is |
| A4 | You want use numbers, not advertising | The request is to check visits |

## Out of Scope

- Counting people who refuse or do not answer.
- A page with the numbers inside the app; they are read in Google Analytics.
- Advertising, remarketing or following people across sites.
- Error reports.

## Open Questions

- **The measurement ID**: needed before publishing. Without it, the app shows no banner and counts nothing.
- **Records of consent**: Google asks sites to keep them. The app has no server, so the record is only in the visitor's own browser (FR1.3). This is not legal advice; ask a specialist if you need certainty.
