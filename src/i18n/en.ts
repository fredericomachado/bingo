const list = new Intl.ListFormat('en')

/**
 * Every text of the app. The other languages must have exactly these entries, so
 * a missing one fails the type check. A text with a count, a name or a list in it
 * is a function, because each language orders and inflects its words differently.
 */
export const en = {
  appTitle: 'Bingo Cards',
  language: 'Language',
  bingo: 'BINGO',
  cancel: 'Cancel',
  privacy: 'Privacy',
  refuse: 'Refuse',
  accept: 'Accept',
  free: 'Free',
  withColon: (label: string) => `${label}:`,
  squareName: (letter: string, row: number) => `${letter} row ${row}`,

  storageProblems: {
    blocked:
      'This browser is blocking saved data, so the app cannot open or keep your cards. ' +
      'Check that you are not in a private window and that cookies are allowed.',
    unreadable:
      'Your saved cards could not be read, so the app started empty. ' +
      'The unreadable data has not been deleted from this phone.',
    'not-saved':
      'Your latest changes could not be saved, and will be lost when the app closes. ' +
      "The browser's storage may be full or blocked.",
  },

  refusals: {
    locked: 'Cards and the way to win are locked until this match ends.',
    'unknown-card': (id: number) => `There is no card ${id}.`,
    'wrong-squares': 'The card is not saved. Correct the marked squares.',
    'wrong-card-number': 'The card is not saved. Correct the card number.',
    'wrong-card-number-and-squares':
      'The card is not saved. Correct the card number and the marked squares.',
    'hits-out-of-range': (min: number, max: number) =>
      `Type a number of hits from ${min} to ${max}.`,
    'squares-not-on-card': 'The drawn shape has squares that are not on a card.',
    'no-square': 'Tap at least one square besides the centre.',
    'match-over': 'This match is over. Start a new match to enter more numbers.',
    'number-out-of-range': (max: number) => `Type a whole number from 1 to ${max}.`,
    'already-entered': (number: number) => `${number} was already entered in this match.`,
    'not-entered': (number: number) => `${number} was not entered in this match.`,
    'no-cards': 'Add a card before entering numbers.',
  },

  cardNumberProblems: {
    'out-of-range': (max: number) => `Type a whole number from 1 to ${max}.`,
    taken: (id: number) => `Another card already has number ${id}.`,
  },

  squareProblems: {
    missing: 'Number missing',
    'not-whole': 'Not a whole number',
    repeated: 'Repeated number',
    'out-of-range': (letter: string, min: number, max: number) =>
      `Column ${letter} takes ${min} to ${max}`,
  },

  rules: {
    horizontal: 'Horizontal line',
    vertical: 'Vertical line',
    diagonal: 'Diagonal line',
    full: 'Full card',
    l: 'L shape',
    x: 'X shape',
    t: 'T shape',
    plus: 'Plus sign',
    corners: 'Four corners',
    frame: 'Outer frame',
    custom: 'Your own shape',
    hits: (count: number) => (count === 1 ? '1 hit' : `${count} hits`),
  },

  questions: {
    changeCard: (id: number) => `Change card ${id}?`,
    addCard: (id: number) => `Add card ${id}?`,
    changeRule: 'Change how to win?',
    clearsMatch: 'This clears the BINGO and the entered numbers, and starts a new match.',
    saveAndStart: 'Save and start new match',
    deleteCard: (id: number) => `Delete card ${id}?`,
    deleteIsFinal: 'The card cannot be brought back.',
    deleteIsFinalAndClearsMatch:
      'The card cannot be brought back. This clears the BINGO and the entered numbers, and starts a new match.',
    confirmDelete: 'Delete card',
    newMatch: 'Start a new match?',
    newMatchClears: 'This match is still in progress. Its entered numbers will be cleared.',
    confirmNewMatch: 'Start new match',
  },

  matchPanel: {
    title: 'Match',
    newMatch: 'New match',
    toWin: 'To win:',
    change: 'Change',
    changeRule: 'Change how to win',
    bingo: 'BINGO!',
    winners: (ids: readonly number[]) =>
      ids.length === 1 ? `Card ${ids[0]} wins` : `Cards ${list.format(ids.map(String))} win`,
    drawnNumber: (max: number) => `Drawn number (1 to ${max})`,
    enter: 'Enter',
    matchOver:
      'This match is over. Start a new match, or remove a number that was entered by mistake.',
    numbersEntered: (count: number) => `Numbers entered (${count})`,
    numbersLatestFirst: 'Numbers entered, latest first',
    remove: (number: number) => `Remove ${number}`,
  },

  cardList: {
    title: (count: number) => `Cards (${count})`,
    add: 'Add card',
    locked: 'Cards are locked until this match ends.',
    empty: 'Add your first card to start playing.',
    card: (id: number) => `Card ${id}`,
    edit: 'Edit',
    editCard: (id: number) => `Edit card ${id}`,
    delete: 'Delete',
    deleteCard: (id: number) => `Delete card ${id}`,
  },

  cardGrid: {
    title: (id: number) => `Numbers of card ${id}`,
    marked: 'marked',
    winning: 'winning',
  },

  cardEditor: {
    editTitle: (id: number) => `Edit card ${id}`,
    newTitle: (id: number) => `New card ${id}`,
    cardNumber: 'Card number',
    hint:
      'Scan the paper card with the camera, or type its 24 numbers. ' +
      'A scan replaces all 24 numbers and keeps the card number.',
    scan: 'Scan card',
    /** What is left to check after a scan. The reader can be sure and still be wrong. */
    check: (yellow: number) => {
      if (yellow === 0) return 'No squares are marked. Compare the numbers with the paper card.'
      const marked = yellow === 1 ? '1 yellow square' : `${yellow} yellow squares`
      return `Check the ${marked}, then compare the rest with the paper card.`
    },
    needsCheck: 'Needs a check',
    save: 'Save card',
  },

  cardScanner: {
    title: 'Scan card',
    hint: 'Fit only the 25 squares into the frame, without the letters above them.',
    liveView: 'Live view of the camera',
    starting: 'Starting the camera…',
    reading:
      'Reading the numbers… The first time takes longer, because the reading software is downloaded.',
    problems: {
      refused:
        'The camera is not allowed. Allow it for this site in your browser settings, then try again.',
      'no-camera': 'No camera was found, or another app is using it.',
      'not-offered':
        'This browser does not offer a camera here. Open the app at its https:// address, in an up-to-date browser.',
      'load-failed':
        'The software that reads the numbers could not be downloaded. Check your internet connection, then try again.',
      'read-failed': 'Something went wrong while reading the numbers.',
      'nothing-read':
        'No number could be read. Fit the 25 squares into the frame, in good light, and hold the phone still.',
    },
    typeNumbers: 'Type the numbers',
    takePicture: 'Take picture',
    tryAgain: 'Try again',
  },

  rulePicker: {
    title: 'How to win',
    anyRow: 'Any one row',
    anyColumn: 'Any one column',
    eitherDiagonal: 'Either diagonal',
    drawShape: 'Draw your own shape',
    numberOfHits: 'Number of hits',
    anywhere: 'Anywhere on the card',
    drawHint: 'Tap the squares that must be marked to win.',
    freeCentre: 'Free centre',
    hitsNeeded: (min: number, max: number) => `Hits needed to win (${min} to ${max})`,
    save: 'Use this',
  },

  consentBanner: {
    title: 'Counting visits',
    question:
      'May Google Analytics count visits and the features you use, with cookies? ' +
      'The app works the same if you refuse.',
  },

  privacyPage: {
    intro:
      'If you accept, this app uses Google Analytics to count how often it is opened and which ' +
      'features are used. Until then, nothing is sent to Google.',
    yourChoice: 'Your choice',
    accepted: 'You accepted. Visits and the features you use are counted.',
    refused: 'You refused. Nothing is counted, and the analytics cookies are deleted.',
    notChosen: 'You have not chosen yet. Nothing is counted.',
    changeAnyTime:
      'You can change your choice here at any time. The choice and its date are saved in this ' +
      'browser only.',
    counted: 'What is counted',
    countedOpening: 'Opening the app',
    countedCard: 'Adding a card, by typing or by scanning',
    countedMatch: 'Starting a match',
    countedBingo: 'Getting a BINGO',
    visitDetails:
      'Google Analytics also receives general details of the visit, such as the kind of phone and ' +
      'browser, the approximate location and the page you came from. ' +
      "Google's advertising features are off.",
    neverSent: 'What never leaves your phone',
    neverSentDetails:
      'Your cards, the drawn numbers and the pictures you take are never sent to anyone.',
    cookies: 'Cookies',
    cookiesKept:
      'If you accept, Google Analytics keeps two cookies in this browser for up to 1 year:',
    /** These two follow the cookie's name. */
    browserCookie: 'tells one browser from another',
    visitCookie: "followed by this app's ID keeps track of the current visit",
    cookiesDeleted: 'If you refuse later, both are deleted.',
    googleLink: 'How Google uses this data (opens in a new tab)',
    back: 'Back',
  },
}

export type Messages = typeof en
