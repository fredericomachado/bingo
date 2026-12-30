import type { Messages } from './en'

const list = new Intl.ListFormat('fr')

/**
 * Neutral French. The space before ":", ";", "?" and "!" is written as \u00a0, a
 * space that never lets the mark move to the next line alone.
 */
export const fr: Messages = {
  appTitle: 'Cartes de bingo',
  language: 'Langue',
  bingo: 'BINGO',
  cancel: 'Annuler',
  privacy: 'Confidentialité',
  refuse: 'Refuser',
  accept: 'Accepter',
  free: 'Libre',
  withColon: (label) => `${label}\u00a0:`,
  squareName: (letter, row) => `${letter} ligne ${row}`,

  storageProblems: {
    blocked:
      'Ce navigateur bloque les données enregistrées, l’application ne peut donc ni ouvrir ni conserver vos cartes. ' +
      'Vérifiez que vous n’êtes pas dans une fenêtre privée et que les cookies sont autorisés.',
    unreadable:
      'Vos cartes enregistrées n’ont pas pu être lues, l’application s’est donc ouverte vide. ' +
      'Les données illisibles n’ont pas été supprimées de ce téléphone.',
    'not-saved':
      'Vos dernières modifications n’ont pas pu être enregistrées et seront perdues à la fermeture de l’application. ' +
      'L’espace de stockage du navigateur est peut-être plein ou bloqué.',
  },

  refusals: {
    locked: 'Les cartes et la façon de gagner sont verrouillées jusqu’à la fin de cette partie.',
    'unknown-card': (id) => `La carte ${id} n’existe pas.`,
    'wrong-squares': 'La carte n’est pas enregistrée. Corrigez les cases signalées.',
    'wrong-card-number': 'La carte n’est pas enregistrée. Corrigez le numéro de la carte.',
    'wrong-card-number-and-squares':
      'La carte n’est pas enregistrée. Corrigez le numéro de la carte et les cases signalées.',
    'hits-out-of-range': (min, max) => `Saisissez un nombre de bons numéros de ${min} à ${max}.`,
    'squares-not-on-card': 'La forme dessinée contient des cases qui ne sont pas sur une carte.',
    'no-square': 'Touchez au moins une case en plus du centre.',
    'match-over':
      'Cette partie est terminée. Commencez une nouvelle partie pour saisir d’autres numéros.',
    'number-out-of-range': (max) => `Saisissez un nombre entier de 1 à ${max}.`,
    'already-entered': (number) => `Le ${number} a déjà été saisi dans cette partie.`,
    'not-entered': (number) => `Le ${number} n’a pas été saisi dans cette partie.`,
    'no-cards': 'Ajoutez une carte avant de saisir des numéros.',
  },

  cardNumberProblems: {
    'out-of-range': (max) => `Saisissez un nombre entier de 1 à ${max}.`,
    taken: (id) => `Une autre carte porte déjà le numéro ${id}.`,
  },

  squareProblems: {
    missing: 'Numéro manquant',
    'not-whole': 'Pas un nombre entier',
    repeated: 'Numéro en double',
    'out-of-range': (letter, min, max) => `La colonne ${letter} va de ${min} à ${max}`,
  },

  rules: {
    horizontal: 'Ligne horizontale',
    vertical: 'Ligne verticale',
    diagonal: 'Ligne diagonale',
    full: 'Carte pleine',
    l: 'Forme en L',
    x: 'Forme en X',
    t: 'Forme en T',
    plus: 'Signe plus',
    corners: 'Quatre coins',
    frame: 'Bord extérieur',
    custom: 'Votre propre forme',
    hits: (count) => (count === 1 ? '1 bon numéro' : `${count} bons numéros`),
  },

  questions: {
    changeCard: (id) => `Modifier la carte ${id}\u00a0?`,
    addCard: (id) => `Ajouter la carte ${id}\u00a0?`,
    changeRule: 'Changer la façon de gagner\u00a0?',
    clearsMatch: 'Cela efface le BINGO et les numéros saisis, et commence une nouvelle partie.',
    saveAndStart: 'Enregistrer et commencer une nouvelle partie',
    deleteCard: (id) => `Supprimer la carte ${id}\u00a0?`,
    deleteIsFinal: 'La carte ne pourra pas être récupérée.',
    deleteIsFinalAndClearsMatch:
      'La carte ne pourra pas être récupérée. Cela efface le BINGO et les numéros saisis, et commence une nouvelle partie.',
    confirmDelete: 'Supprimer la carte',
    newMatch: 'Commencer une nouvelle partie\u00a0?',
    newMatchClears: 'Cette partie est encore en cours. Les numéros saisis seront effacés.',
    confirmNewMatch: 'Commencer une nouvelle partie',
  },

  matchPanel: {
    title: 'Partie',
    newMatch: 'Nouvelle partie',
    toWin: 'Pour gagner\u00a0:',
    change: 'Changer',
    changeRule: 'Changer la façon de gagner',
    bingo: 'BINGO\u00a0!',
    winners: (ids) =>
      ids.length === 1
        ? `La carte ${ids[0]} gagne`
        : `Les cartes ${list.format(ids.map(String))} gagnent`,
    drawnNumber: (max) => `Numéro tiré (de 1 à ${max})`,
    enter: 'Valider',
    matchOver:
      'Cette partie est terminée. Commencez une nouvelle partie ou retirez un numéro saisi par erreur.',
    numbersEntered: (count) => `Numéros saisis (${count})`,
    numbersLatestFirst: 'Numéros saisis, du plus récent au plus ancien',
    remove: (number) => `Retirer le ${number}`,
  },

  cardList: {
    title: (count) => `Cartes (${count})`,
    add: 'Ajouter une carte',
    locked: 'Les cartes sont verrouillées jusqu’à la fin de cette partie.',
    empty: 'Ajoutez votre première carte pour commencer à jouer.',
    card: (id) => `Carte ${id}`,
    edit: 'Modifier',
    editCard: (id) => `Modifier la carte ${id}`,
    delete: 'Supprimer',
    deleteCard: (id) => `Supprimer la carte ${id}`,
  },

  cardGrid: {
    title: (id) => `Numéros de la carte ${id}`,
    marked: 'marqué',
    winning: 'gagnant',
  },

  cardEditor: {
    editTitle: (id) => `Modifier la carte ${id}`,
    newTitle: (id) => `Nouvelle carte ${id}`,
    cardNumber: 'Numéro de la carte',
    hint:
      'Scannez la carte en papier avec l’appareil photo ou saisissez ses 24 numéros. ' +
      'Un scan remplace les 24 numéros et conserve le numéro de la carte.',
    scan: 'Scanner la carte',
    check: (yellow) => {
      if (yellow === 0) {
        return 'Aucune case n’est signalée. Comparez les numéros avec la carte en papier.'
      }
      const marked = yellow === 1 ? '1 case jaune' : `les ${yellow} cases jaunes`
      return `Vérifiez ${marked}, puis comparez le reste avec la carte en papier.`
    },
    needsCheck: 'À vérifier',
    save: 'Enregistrer la carte',
  },

  cardScanner: {
    title: 'Scanner la carte',
    hint: 'Placez uniquement les 25 cases dans le cadre, sans les lettres au-dessus.',
    liveView: 'Vue en direct de l’appareil photo',
    starting: 'Ouverture de l’appareil photo…',
    reading:
      'Lecture des numéros… La première fois prend plus de temps, car le logiciel de lecture est téléchargé.',
    problems: {
      refused:
        'L’appareil photo n’est pas autorisé. Autorisez-le pour ce site dans les réglages du navigateur, puis réessayez.',
      'no-camera': 'Aucun appareil photo n’a été trouvé, ou une autre application l’utilise.',
      'not-offered':
        'Ce navigateur ne donne pas accès à un appareil photo ici. Ouvrez l’application à son adresse https://, dans un navigateur à jour.',
      'load-failed':
        'Le logiciel qui lit les numéros n’a pas pu être téléchargé. Vérifiez votre connexion à Internet, puis réessayez.',
      'read-failed': 'Un problème est survenu pendant la lecture des numéros.',
      'nothing-read':
        'Aucun numéro n’a pu être lu. Placez les 25 cases dans le cadre, avec un bon éclairage, et ne bougez pas le téléphone.',
    },
    typeNumbers: 'Saisir les numéros',
    takePicture: 'Prendre la photo',
    tryAgain: 'Réessayer',
  },

  rulePicker: {
    title: 'Comment gagner',
    anyRow: 'N’importe quelle ligne',
    anyColumn: 'N’importe quelle colonne',
    eitherDiagonal: 'L’une ou l’autre des diagonales',
    drawShape: 'Dessiner votre propre forme',
    numberOfHits: 'Nombre de bons numéros',
    anywhere: 'N’importe où sur la carte',
    drawHint: 'Touchez les cases qui doivent être marquées pour gagner.',
    freeCentre: 'Centre libre',
    hitsNeeded: (min, max) => `Bons numéros nécessaires pour gagner (de ${min} à ${max})`,
    save: 'Choisir',
  },

  consentBanner: {
    title: 'Comptage des visites',
    question:
      'Google Analytics peut-il compter les visites et les fonctionnalités que vous utilisez, avec des cookies\u00a0? ' +
      'L’application fonctionne de la même façon si vous refusez.',
  },

  privacyPage: {
    intro:
      'Si vous acceptez, cette application utilise Google Analytics pour compter combien de fois elle est ouverte et quelles ' +
      'fonctionnalités sont utilisées. D’ici là, rien n’est envoyé à Google.',
    yourChoice: 'Votre choix',
    accepted:
      'Vous avez accepté. Les visites et les fonctionnalités que vous utilisez sont comptées.',
    refused: 'Vous avez refusé. Rien n’est compté et les cookies d’analyse sont supprimés.',
    notChosen: 'Vous n’avez pas encore choisi. Rien n’est compté.',
    changeAnyTime:
      'Vous pouvez modifier votre choix ici à tout moment. Le choix et sa date sont enregistrés ' +
      'uniquement dans ce navigateur.',
    counted: 'Ce qui est compté',
    countedOpening: 'L’ouverture de l’application',
    countedCard: 'L’ajout d’une carte, par saisie ou par scan',
    countedMatch: 'Le début d’une partie',
    countedBingo: 'L’obtention d’un BINGO',
    visitDetails:
      'Google Analytics reçoit aussi des informations générales sur la visite, comme le type de téléphone et de ' +
      'navigateur, la position approximative et la page d’où vous venez. ' +
      'Les fonctionnalités publicitaires de Google sont désactivées.',
    neverSent: 'Ce qui ne quitte jamais votre téléphone',
    neverSentDetails:
      'Vos cartes, les numéros tirés et les photos que vous prenez ne sont jamais envoyés à qui que ce soit.',
    cookies: 'Cookies',
    cookiesKept:
      'Si vous acceptez, Google Analytics conserve deux cookies dans ce navigateur pendant 1 an au maximum\u00a0:',
    browserCookie: 'distingue un navigateur d’un autre',
    visitCookie: 'suivi de l’identifiant de cette application, assure le suivi de la visite en cours',
    cookiesDeleted: 'Si vous refusez plus tard, les deux sont supprimés.',
    googleLink: 'Comment Google utilise ces données (s’ouvre dans un nouvel onglet)',
    back: 'Retour',
  },
}
