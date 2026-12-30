import type { Messages } from './en'

const list = new Intl.ListFormat('pt-BR')

export const ptBR: Messages = {
  appTitle: 'Cartelas de Bingo',
  language: 'Idioma',
  bingo: 'BINGO',
  cancel: 'Cancelar',
  privacy: 'Privacidade',
  refuse: 'Recusar',
  accept: 'Aceitar',
  free: 'Livre',
  withColon: (label) => `${label}:`,
  squareName: (letter, row) => `${letter} linha ${row}`,

  storageProblems: {
    blocked:
      'Este navegador está bloqueando os dados salvos, por isso o app não consegue abrir nem guardar suas cartelas. ' +
      'Verifique se você não está em uma janela anônima e se os cookies estão permitidos.',
    unreadable:
      'Não foi possível ler suas cartelas salvas, por isso o app abriu vazio. ' +
      'Os dados ilegíveis não foram apagados deste celular.',
    'not-saved':
      'Não foi possível salvar suas últimas alterações, e elas serão perdidas quando o app for fechado. ' +
      'O armazenamento do navegador pode estar cheio ou bloqueado.',
  },

  refusals: {
    locked: 'As cartelas e a forma de ganhar ficam bloqueadas até o fim desta partida.',
    'unknown-card': (id) => `Não existe a cartela ${id}.`,
    'wrong-squares': 'A cartela não foi salva. Corrija os quadrados destacados.',
    'wrong-card-number': 'A cartela não foi salva. Corrija o número da cartela.',
    'wrong-card-number-and-squares':
      'A cartela não foi salva. Corrija o número da cartela e os quadrados destacados.',
    'hits-out-of-range': (min, max) => `Digite uma quantidade de acertos de ${min} a ${max}.`,
    'squares-not-on-card': 'A forma desenhada tem quadrados que não existem na cartela.',
    'no-square': 'Toque em pelo menos um quadrado além do centro.',
    'match-over': 'Esta partida terminou. Comece uma nova partida para anotar mais números.',
    'number-out-of-range': (max) => `Digite um número inteiro de 1 a ${max}.`,
    'already-entered': (number) => `O número ${number} já foi anotado nesta partida.`,
    'not-entered': (number) => `O número ${number} não foi anotado nesta partida.`,
    'no-cards': 'Adicione uma cartela antes de anotar números.',
  },

  cardNumberProblems: {
    'out-of-range': (max) => `Digite um número inteiro de 1 a ${max}.`,
    taken: (id) => `Outra cartela já tem o número ${id}.`,
  },

  squareProblems: {
    missing: 'Falta o número',
    'not-whole': 'Não é um número inteiro',
    repeated: 'Número repetido',
    'out-of-range': (letter, min, max) => `A coluna ${letter} vai de ${min} a ${max}`,
  },

  rules: {
    horizontal: 'Linha horizontal',
    vertical: 'Linha vertical',
    diagonal: 'Linha diagonal',
    full: 'Cartela cheia',
    l: 'Forma de L',
    x: 'Forma de X',
    t: 'Forma de T',
    plus: 'Sinal de mais',
    corners: 'Quatro cantos',
    frame: 'Borda externa',
    custom: 'Sua própria forma',
    hits: (count) => (count === 1 ? '1 acerto' : `${count} acertos`),
  },

  questions: {
    changeCard: (id) => `Alterar a cartela ${id}?`,
    addCard: (id) => `Adicionar a cartela ${id}?`,
    changeRule: 'Mudar a forma de ganhar?',
    clearsMatch: 'Isso apaga o BINGO e os números anotados e começa uma nova partida.',
    saveAndStart: 'Salvar e começar nova partida',
    deleteCard: (id) => `Excluir a cartela ${id}?`,
    deleteIsFinal: 'Não será possível recuperar a cartela.',
    deleteIsFinalAndClearsMatch:
      'Não será possível recuperar a cartela. Isso apaga o BINGO e os números anotados e começa uma nova partida.',
    confirmDelete: 'Excluir cartela',
    newMatch: 'Começar uma nova partida?',
    newMatchClears: 'Esta partida ainda está em andamento. Os números anotados serão apagados.',
    confirmNewMatch: 'Começar nova partida',
  },

  matchPanel: {
    title: 'Partida',
    newMatch: 'Nova partida',
    toWin: 'Para ganhar:',
    change: 'Mudar',
    changeRule: 'Mudar a forma de ganhar',
    bingo: 'BINGO!',
    winners: (ids) =>
      ids.length === 1
        ? `A cartela ${ids[0]} ganhou`
        : `As cartelas ${list.format(ids.map(String))} ganharam`,
    drawnNumber: (max) => `Número sorteado (1 a ${max})`,
    enter: 'Anotar',
    matchOver:
      'Esta partida terminou. Comece uma nova partida ou remova um número anotado por engano.',
    numbersEntered: (count) => `Números anotados (${count})`,
    numbersLatestFirst: 'Números anotados, do mais recente ao mais antigo',
    remove: (number) => `Remover ${number}`,
  },

  cardList: {
    title: (count) => `Cartelas (${count})`,
    add: 'Adicionar cartela',
    locked: 'As cartelas ficam bloqueadas até o fim desta partida.',
    empty: 'Adicione sua primeira cartela para começar a jogar.',
    card: (id) => `Cartela ${id}`,
    edit: 'Editar',
    editCard: (id) => `Editar cartela ${id}`,
    delete: 'Excluir',
    deleteCard: (id) => `Excluir cartela ${id}`,
  },

  cardGrid: {
    title: (id) => `Números da cartela ${id}`,
    marked: 'marcado',
    winning: 'vencedor',
  },

  cardEditor: {
    editTitle: (id) => `Editar cartela ${id}`,
    newTitle: (id) => `Nova cartela ${id}`,
    cardNumber: 'Número da cartela',
    hint:
      'Escaneie a cartela de papel com a câmera ou digite os 24 números. ' +
      'O escaneamento substitui todos os 24 números e mantém o número da cartela.',
    scan: 'Escanear cartela',
    check: (yellow) => {
      if (yellow === 0) {
        return 'Nenhum quadrado está destacado. Compare os números com a cartela de papel.'
      }
      const marked = yellow === 1 ? '1 quadrado amarelo' : `os ${yellow} quadrados amarelos`
      return `Confira ${marked} e depois compare o restante com a cartela de papel.`
    },
    needsCheck: 'Precisa ser conferido',
    save: 'Salvar cartela',
  },

  cardScanner: {
    title: 'Escanear cartela',
    hint: 'Encaixe somente os 25 quadrados na moldura, sem as letras acima deles.',
    liveView: 'Imagem ao vivo da câmera',
    starting: 'Abrindo a câmera…',
    reading:
      'Lendo os números… A primeira vez demora mais, porque o programa de leitura é baixado.',
    problems: {
      refused:
        'A câmera não está permitida. Permita o uso dela para este site nas configurações do navegador e tente de novo.',
      'no-camera': 'Nenhuma câmera foi encontrada, ou outro app está usando a câmera.',
      'not-offered':
        'Este navegador não oferece uma câmera aqui. Abra o app pelo endereço https://, em um navegador atualizado.',
      'load-failed':
        'Não foi possível baixar o programa que lê os números. Verifique sua conexão com a internet e tente de novo.',
      'read-failed': 'Algo deu errado durante a leitura dos números.',
      'nothing-read':
        'Não foi possível ler nenhum número. Encaixe os 25 quadrados na moldura, com boa luz, e mantenha o celular parado.',
    },
    typeNumbers: 'Digitar os números',
    takePicture: 'Tirar foto',
    tryAgain: 'Tentar de novo',
  },

  rulePicker: {
    title: 'Como ganhar',
    anyRow: 'Qualquer linha',
    anyColumn: 'Qualquer coluna',
    eitherDiagonal: 'Qualquer uma das diagonais',
    drawShape: 'Desenhar sua própria forma',
    numberOfHits: 'Quantidade de acertos',
    anywhere: 'Em qualquer lugar da cartela',
    drawHint: 'Toque nos quadrados que precisam estar marcados para ganhar.',
    freeCentre: 'Centro livre',
    hitsNeeded: (min, max) => `Acertos necessários para ganhar (${min} a ${max})`,
    save: 'Usar esta',
  },

  consentBanner: {
    title: 'Contagem de visitas',
    question:
      'O Google Analytics pode contar as visitas e os recursos que você usa, com cookies? ' +
      'O app funciona do mesmo jeito se você recusar.',
  },

  privacyPage: {
    intro:
      'Se você aceitar, este app usa o Google Analytics para contar quantas vezes ele é aberto e quais ' +
      'recursos são usados. Até lá, nada é enviado ao Google.',
    yourChoice: 'Sua escolha',
    accepted: 'Você aceitou. As visitas e os recursos que você usa são contados.',
    refused: 'Você recusou. Nada é contado, e os cookies de análise são excluídos.',
    notChosen: 'Você ainda não escolheu. Nada é contado.',
    changeAnyTime:
      'Você pode mudar sua escolha aqui a qualquer momento. A escolha e a data dela são salvas ' +
      'somente neste navegador.',
    counted: 'O que é contado',
    countedOpening: 'Abrir o app',
    countedCard: 'Adicionar uma cartela, digitando ou escaneando',
    countedMatch: 'Começar uma partida',
    countedBingo: 'Fazer um BINGO',
    visitDetails:
      'O Google Analytics também recebe dados gerais da visita, como o tipo de celular e de ' +
      'navegador, a localização aproximada e a página de onde você veio. ' +
      'Os recursos de publicidade do Google estão desativados.',
    neverSent: 'O que nunca sai do seu celular',
    neverSentDetails:
      'Suas cartelas, os números sorteados e as fotos que você tira nunca são enviados a ninguém.',
    cookies: 'Cookies',
    cookiesKept:
      'Se você aceitar, o Google Analytics mantém dois cookies neste navegador por até 1 ano:',
    browserCookie: 'distingue um navegador de outro',
    visitCookie: 'seguido do ID deste app, acompanha a visita atual',
    cookiesDeleted: 'Se você recusar depois, os dois são excluídos.',
    googleLink: 'Como o Google usa esses dados (abre em uma nova aba)',
    back: 'Voltar',
  },
}
