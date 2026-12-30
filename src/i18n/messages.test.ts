import { describe, expect, it } from 'vitest'
import { LANGUAGES, type Language } from './language'
import { MESSAGES } from './messages'

type Values = (string | number | number[])[]

/** Values for every text that takes some. A new one must be added here. */
const VALUES: Record<string, Values[]> = {
  withColon: [['Label']],
  squareName: [['B', 3]],
  'refusals.unknown-card': [[27]],
  'refusals.hits-out-of-range': [[1, 24]],
  'refusals.number-out-of-range': [[75]],
  'refusals.already-entered': [[40]],
  'refusals.not-entered': [[40]],
  'cardNumberProblems.out-of-range': [[999_999]],
  'cardNumberProblems.taken': [[27]],
  'squareProblems.out-of-range': [['G', 46, 60]],
  'rules.hits': [[1], [6]],
  'questions.changeCard': [[27]],
  'questions.addCard': [[27]],
  'questions.deleteCard': [[27]],
  'matchPanel.winners': [[[2]], [[2, 3]], [[2, 3, 14]]],
  'matchPanel.drawnNumber': [[75]],
  'matchPanel.numbersEntered': [[12]],
  'matchPanel.remove': [[40]],
  'cardList.title': [[12]],
  'cardList.card': [[27]],
  'cardList.editCard': [[27]],
  'cardList.deleteCard': [[27]],
  'cardGrid.title': [[27]],
  'cardEditor.editTitle': [[27]],
  'cardEditor.newTitle': [[27]],
  'cardEditor.check': [[1], [2]],
  'rulePicker.hitsNeeded': [[1, 24]],
}

/** Texts that may read the same as in English. */
const SAME_AS_ENGLISH = ['bingo', 'matchPanel.bingo', 'privacyPage.cookies', 'withColon']

/** Lists every entry with its path, such as "cardList.add". */
function entriesOf(value: object, path = ''): [string, unknown][] {
  return Object.entries(value).flatMap(([key, entry]) =>
    typeof entry === 'object' ? entriesOf(entry, `${path}${key}.`) : [[path + key, entry]],
  )
}

/** Every text of a language by its path, filled in with the values above. */
function textsOf(language: Language): Map<string, string> {
  const texts = new Map<string, string>()
  for (const [path, entry] of entriesOf(MESSAGES[language])) {
    if (typeof entry === 'function') {
      for (const values of VALUES[path]) texts.set(`${path}(${values})`, entry(...values))
    } else {
      texts.set(path, String(entry))
    }
  }
  return texts
}

const codes = LANGUAGES.map(({ code }) => code)
const translations = codes.filter((code) => code !== 'en')

describe('languages: texts', () => {
  it.each(codes)('NFR3 has every text in %s, and none is empty', (language) => {
    const paths = entriesOf(MESSAGES[language]).map(([path]) => path)
    expect(paths.sort()).toEqual(
      entriesOf(MESSAGES.en)
        .map(([path]) => path)
        .sort(),
    )
    for (const [path, text] of textsOf(language)) expect(text.trim(), path).not.toBe('')
  })

  it.each(codes)('FR2.4 shows every value it is given in %s', (language) => {
    const withValues = entriesOf(MESSAGES[language]).filter(([, e]) => typeof e === 'function')
    expect(withValues.map(([path]) => path).sort()).toEqual(Object.keys(VALUES).sort())

    const texts = textsOf(language)
    for (const [path, samples] of Object.entries(VALUES)) {
      for (const values of samples) {
        const text = texts.get(`${path}(${values})`)
        for (const value of values.flat()) expect(text, path).toContain(String(value))
      }
    }
  })

  it.each(translations)('FR2.1 leaves no text in English in %s', (language) => {
    const english = textsOf('en')
    const same = [...textsOf(language)]
      .filter(([path, text]) => english.get(path) === text)
      .map(([path]) => path.replace(/\(.*$/, ''))
    expect(same.filter((path) => !SAME_AS_ENGLISH.includes(path))).toEqual([])
  })

  it.each<[Language, string[], string[]]>([
    ['en', ['1 hit', '6 hits'], ['Card 2 wins', 'Cards 2 and 3 win', 'Cards 2, 3, and 14 win']],
    [
      'pt-BR',
      ['1 acerto', '6 acertos'],
      ['A cartela 2 ganhou', 'As cartelas 2 e 3 ganharam', 'As cartelas 2, 3 e 14 ganharam'],
    ],
    [
      'es',
      ['1 acierto', '6 aciertos'],
      ['Gana el cartón 2', 'Ganan los cartones 2 y 3', 'Ganan los cartones 2, 3 y 14'],
    ],
    [
      'fr',
      ['1 bon numéro', '6 bons numéros'],
      ['La carte 2 gagne', 'Les cartes 2 et 3 gagnent', 'Les cartes 2, 3 et 14 gagnent'],
    ],
  ])('FR2.4 follows the grammar of %s for counts and lists', (language, hits, winners) => {
    const { rules, matchPanel } = MESSAGES[language]
    expect([1, 6].map(rules.hits)).toEqual(hits)
    expect([[2], [2, 3], [2, 3, 14]].map(matchPanel.winners)).toEqual(winners)
  })

  it('FR2.4 keeps a French mark on the same line as the word before it', () => {
    for (const [path, text] of textsOf('fr')) {
      expect(text.replaceAll('https:', ''), path).not.toMatch(/[^\u00a0][:;?!]/)
    }
  })

  it.each(codes)('FR2.5 writes BINGO as on the paper card in %s', (language) => {
    const { bingo, matchPanel, squareName } = MESSAGES[language]
    expect(bingo).toBe('BINGO')
    expect(matchPanel.bingo).toContain('BINGO')
    expect(squareName('G', 1)).toMatch(/^G /)
  })
})
