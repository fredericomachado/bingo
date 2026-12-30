import type { Messages } from './en'

const list = new Intl.ListFormat('es')

/** Neutral Spanish: words that are understood both in Spain and in Latin America. */
export const es: Messages = {
  appTitle: 'Cartones de bingo',
  language: 'Idioma',
  bingo: 'BINGO',
  cancel: 'Cancelar',
  privacy: 'Privacidad',
  refuse: 'Rechazar',
  accept: 'Aceptar',
  free: 'Libre',
  withColon: (label) => `${label}:`,
  squareName: (letter, row) => `${letter} fila ${row}`,

  storageProblems: {
    blocked:
      'Este navegador está bloqueando los datos guardados, así que la aplicación no puede abrir ni conservar tus cartones. ' +
      'Comprueba que no estás en una ventana privada y que las cookies están permitidas.',
    unreadable:
      'No se pudieron leer tus cartones guardados, así que la aplicación se abrió vacía. ' +
      'Los datos ilegibles no se han borrado de este teléfono.',
    'not-saved':
      'No se pudieron guardar tus últimos cambios y se perderán cuando se cierre la aplicación. ' +
      'Es posible que el almacenamiento del navegador esté lleno o bloqueado.',
  },

  refusals: {
    locked: 'Los cartones y la forma de ganar están bloqueados hasta que termine esta partida.',
    'unknown-card': (id) => `No existe el cartón ${id}.`,
    'wrong-squares': 'El cartón no se ha guardado. Corrige las casillas señaladas.',
    'wrong-card-number': 'El cartón no se ha guardado. Corrige el número del cartón.',
    'wrong-card-number-and-squares':
      'El cartón no se ha guardado. Corrige el número del cartón y las casillas señaladas.',
    'hits-out-of-range': (min, max) => `Escribe una cantidad de aciertos del ${min} al ${max}.`,
    'squares-not-on-card': 'La forma dibujada tiene casillas que no están en el cartón.',
    'no-square': 'Toca al menos una casilla además del centro.',
    'match-over': 'Esta partida ha terminado. Empieza una nueva partida para anotar más números.',
    'number-out-of-range': (max) => `Escribe un número entero del 1 al ${max}.`,
    'already-entered': (number) => `El ${number} ya está anotado en esta partida.`,
    'not-entered': (number) => `El ${number} no está anotado en esta partida.`,
    'no-cards': 'Agrega un cartón antes de anotar números.',
  },

  cardNumberProblems: {
    'out-of-range': (max) => `Escribe un número entero del 1 al ${max}.`,
    taken: (id) => `Otro cartón ya tiene el número ${id}.`,
  },

  squareProblems: {
    missing: 'Falta el número',
    'not-whole': 'No es un número entero',
    repeated: 'Número repetido',
    'out-of-range': (letter, min, max) => `La columna ${letter} va del ${min} al ${max}`,
  },

  rules: {
    horizontal: 'Línea horizontal',
    vertical: 'Línea vertical',
    diagonal: 'Línea diagonal',
    full: 'Cartón lleno',
    l: 'Forma de L',
    x: 'Forma de X',
    t: 'Forma de T',
    plus: 'Signo más',
    corners: 'Cuatro esquinas',
    frame: 'Borde exterior',
    custom: 'Tu propia forma',
    hits: (count) => (count === 1 ? '1 acierto' : `${count} aciertos`),
  },

  questions: {
    changeCard: (id) => `¿Cambiar el cartón ${id}?`,
    addCard: (id) => `¿Agregar el cartón ${id}?`,
    changeRule: '¿Cambiar la forma de ganar?',
    clearsMatch: 'Esto borra el BINGO y los números anotados, y empieza una nueva partida.',
    saveAndStart: 'Guardar y empezar nueva partida',
    deleteCard: (id) => `¿Borrar el cartón ${id}?`,
    deleteIsFinal: 'El cartón no se podrá recuperar.',
    deleteIsFinalAndClearsMatch:
      'El cartón no se podrá recuperar. Esto borra el BINGO y los números anotados, y empieza una nueva partida.',
    confirmDelete: 'Borrar cartón',
    newMatch: '¿Empezar una nueva partida?',
    newMatchClears: 'Esta partida todavía está en curso. Se borrarán los números anotados.',
    confirmNewMatch: 'Empezar nueva partida',
  },

  matchPanel: {
    title: 'Partida',
    newMatch: 'Nueva partida',
    toWin: 'Para ganar:',
    change: 'Cambiar',
    changeRule: 'Cambiar la forma de ganar',
    bingo: '¡BINGO!',
    winners: (ids) =>
      ids.length === 1
        ? `Gana el cartón ${ids[0]}`
        : `Ganan los cartones ${list.format(ids.map(String))}`,
    drawnNumber: (max) => `Número sorteado (del 1 al ${max})`,
    enter: 'Anotar',
    matchOver:
      'Esta partida ha terminado. Empieza una nueva partida o quita un número anotado por error.',
    numbersEntered: (count) => `Números anotados (${count})`,
    numbersLatestFirst: 'Números anotados, del más reciente al más antiguo',
    remove: (number) => `Quitar ${number}`,
  },

  cardList: {
    title: (count) => `Cartones (${count})`,
    add: 'Agregar cartón',
    locked: 'Los cartones están bloqueados hasta que termine esta partida.',
    empty: 'Agrega tu primer cartón para empezar a jugar.',
    card: (id) => `Cartón ${id}`,
    edit: 'Editar',
    editCard: (id) => `Editar cartón ${id}`,
    delete: 'Borrar',
    deleteCard: (id) => `Borrar cartón ${id}`,
  },

  cardGrid: {
    title: (id) => `Números del cartón ${id}`,
    marked: 'marcado',
    winning: 'ganador',
  },

  cardEditor: {
    editTitle: (id) => `Editar cartón ${id}`,
    newTitle: (id) => `Nuevo cartón ${id}`,
    cardNumber: 'Número del cartón',
    hint:
      'Escanea el cartón de papel con la cámara o escribe sus 24 números. ' +
      'Al escanear se reemplazan los 24 números y se mantiene el número del cartón.',
    scan: 'Escanear cartón',
    check: (yellow) => {
      if (yellow === 0) {
        return 'No hay casillas señaladas. Compara los números con el cartón de papel.'
      }
      const marked = yellow === 1 ? '1 casilla amarilla' : `las ${yellow} casillas amarillas`
      return `Revisa ${marked} y luego compara el resto con el cartón de papel.`
    },
    needsCheck: 'Hay que revisarla',
    save: 'Guardar cartón',
  },

  cardScanner: {
    title: 'Escanear cartón',
    hint: 'Encaja solo las 25 casillas en el marco, sin las letras de arriba.',
    liveView: 'Imagen en directo de la cámara',
    starting: 'Abriendo la cámara…',
    reading:
      'Leyendo los números… La primera vez tarda más, porque se descarga el programa de lectura.',
    problems: {
      refused:
        'La cámara no está permitida. Permítela para este sitio en los ajustes del navegador y vuelve a intentarlo.',
      'no-camera': 'No se encontró ninguna cámara, o la está usando otra aplicación.',
      'not-offered':
        'Este navegador no ofrece una cámara aquí. Abre la aplicación en su dirección https://, con un navegador actualizado.',
      'load-failed':
        'No se pudo descargar el programa que lee los números. Comprueba tu conexión a internet y vuelve a intentarlo.',
      'read-failed': 'Algo salió mal al leer los números.',
      'nothing-read':
        'No se pudo leer ningún número. Encaja las 25 casillas en el marco, con buena luz, y mantén quieto el teléfono.',
    },
    typeNumbers: 'Escribir los números',
    takePicture: 'Tomar foto',
    tryAgain: 'Volver a intentar',
  },

  rulePicker: {
    title: 'Cómo ganar',
    anyRow: 'Cualquier fila',
    anyColumn: 'Cualquier columna',
    eitherDiagonal: 'Cualquiera de las dos diagonales',
    drawShape: 'Dibujar tu propia forma',
    numberOfHits: 'Cantidad de aciertos',
    anywhere: 'En cualquier lugar del cartón',
    drawHint: 'Toca las casillas que deben estar marcadas para ganar.',
    freeCentre: 'Centro libre',
    hitsNeeded: (min, max) => `Aciertos necesarios para ganar (del ${min} al ${max})`,
    save: 'Usar esta',
  },

  consentBanner: {
    title: 'Recuento de visitas',
    question:
      '¿Puede Google Analytics contar las visitas y las funciones que usas, mediante cookies? ' +
      'La aplicación funciona igual si lo rechazas.',
  },

  privacyPage: {
    intro:
      'Si aceptas, esta aplicación usa Google Analytics para contar cuántas veces se abre y qué ' +
      'funciones se usan. Hasta entonces, no se envía nada a Google.',
    yourChoice: 'Tu elección',
    accepted: 'Has aceptado. Se cuentan las visitas y las funciones que usas.',
    refused: 'Has rechazado. No se cuenta nada y las cookies de análisis se eliminan.',
    notChosen: 'Todavía no has elegido. No se cuenta nada.',
    changeAnyTime:
      'Puedes cambiar tu elección aquí en cualquier momento. La elección y su fecha se guardan ' +
      'solo en este navegador.',
    counted: 'Qué se cuenta',
    countedOpening: 'Abrir la aplicación',
    countedCard: 'Agregar un cartón, escribiéndolo o escaneándolo',
    countedMatch: 'Empezar una partida',
    countedBingo: 'Conseguir un BINGO',
    visitDetails:
      'Google Analytics también recibe datos generales de la visita, como el tipo de teléfono y de ' +
      'navegador, la ubicación aproximada y la página desde la que llegaste. ' +
      'Las funciones de publicidad de Google están desactivadas.',
    neverSent: 'Lo que nunca sale de tu teléfono',
    neverSentDetails:
      'Tus cartones, los números sorteados y las fotos que tomas nunca se envían a nadie.',
    cookies: 'Cookies',
    cookiesKept:
      'Si aceptas, Google Analytics guarda dos cookies en este navegador durante un máximo de 1 año:',
    browserCookie: 'distingue un navegador de otro',
    visitCookie: 'seguido del ID de esta aplicación, lleva el registro de la visita actual',
    cookiesDeleted: 'Si rechazas más adelante, las dos se eliminan.',
    googleLink: 'Cómo usa Google estos datos (se abre en una pestaña nueva)',
    back: 'Volver',
  },
}
