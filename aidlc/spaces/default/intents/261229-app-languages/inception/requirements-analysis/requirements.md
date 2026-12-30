# Requirements: App in Four Languages

## Intent Analysis

- **Request**: "add i18n for this project with inglish, portuguese, spanish and french"
- **Goal**: people who speak English, Brazilian Portuguese, Spanish or French can use the whole app in their own language.
- **Type**: enhancement of an existing app. It touches the text on every screen, but not the bingo rules or the saved cards.

## Functional Requirements

### FR1: Choose the language

- **FR1.1**: The app offers four languages: English, Brazilian Portuguese, Spanish and French. (Request, Q1)
- **FR1.2**: When no language has been chosen, the app follows the phone's list of preferred languages and shows the first one it has. Any regional form counts, so a phone set to Mexican Spanish gets Spanish, and one set to European Portuguese gets Brazilian Portuguese. If none matches, the app is in English. (Q2)
- **FR1.3**: The bottom of the main screen has a language menu. It names each language in that language: English, Português, Español, Français. (Q3)
- **FR1.4**: Choosing a language changes all text on the screen at once, without reloading, including any message already showing. Cards, drawn numbers and the current match stay as they are. (Q2, Q3)
- **FR1.5**: The choice is remembered in that browser and used the next time, even if the phone's language is different. (Q2)

### FR2: Translate the text

- **FR2.1**: All text the app shows is in the chosen language: headings, buttons, hints, field labels, ways to win, confirmations and error messages. (Request)
- **FR2.2**: Text read only by screen readers is translated too, and the page tells the browser its language, so it is read with the right pronunciation. (Request)
- **FR2.3**: The page title in the browser tab is translated. (Request)
- **FR2.4**: Counts and lists follow each language's grammar, for example "1 hit" and "6 hits", or "Cards 2 and 3 win". (Request)
- **FR2.5**: The word "BINGO" and the column letters B, I, N, G, O are the same in every language, because they match the paper card. (Assumption A1)

### FR3: README

- **FR3.1**: The README stays in English. It says which languages the app has and how to change the language. (Q4)

## Non-Functional Requirements

- **NFR1**: Cards, the way to win and the match saved by the version live today load unchanged after the update. A missing or damaged language choice never affects them; the app then follows FR1.2.
- **NFR2**: In all four languages, every screen fits a 360 px wide phone without sideways scroll, no text is cut off or overlaps, and controls stay at least 44 px high.
- **NFR3**: No text is missing in any language. An automatic check fails if a text exists in one language but not in the others.
- **NFR4**: If the browser cannot save the choice, the language still changes until the app is closed.
- **NFR5**: The language menu has a label and works with a keyboard and a screen reader.

## Constraints

- No server, account or running cost. Translations are part of the app; nothing is sent to a translation service.
- The app is one page at one address, so all languages share that address.
- The message shown when JavaScript is turned off stays in English, because the app cannot run to translate it.
- **Visit analytics** (`261229-visit-analytics`) is separate work that is still open and adds a banner and a privacy page in English. See A3.

## Assumptions

| ID | Assumption | Why |
|---|---|---|
| A1 | "BINGO" and its letters are not translated | They are printed on the paper cards |
| A2 | Spanish and French use neutral wording that suits any country | No country was named |
| A3 | If the visit analytics texts are in the app when this is built, they are translated here. If they come later, that work adds all four languages | NFR3 needs every text in every language |
| A4 | I write the translations, and a fluent speaker reads them before or after publishing | Automatic checks find missing text, not awkward wording |

## Out of Scope

- Translating the README or the `aidlc/` documents.
- Other languages, or European Portuguese.
- A separate address for each language.
- Scanning changes; it reads digits only.

## Open Questions

- **Who reads the translations?** Tell me if you know someone fluent in Spanish or French. This does not hold up the build.
