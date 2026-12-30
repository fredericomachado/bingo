import { CARD_SIZE, columnOf, MAX_NUMBER, type SquareError } from '../domain/card'
import { type CardIdProblem, MAX_CARD_ID, type RefusalReason } from '../domain/match'
import { MAX_HITS, MIN_HITS } from '../domain/rules'
import type { WinRule } from '../domain/types'
import type { Messages } from './messages'

/** Names a square the way people read a card, such as "B row 1". */
export function describeSquare(t: Messages, square: number): string {
  return t.squareName(columnOf(square).letter, Math.floor(square / CARD_SIZE) + 1)
}

export function describeRule(t: Messages, rule: WinRule): string {
  switch (rule.kind) {
    case 'shape':
      return t.rules[rule.shape]
    case 'hits':
      return t.rules.hits(rule.count)
    default:
      return t.rules[rule.kind]
  }
}

export function describeSquareProblem(t: Messages, { square, problem }: SquareError): string {
  if (problem !== 'out-of-range') return t.squareProblems[problem]
  const { letter, min, max } = columnOf(square)
  return t.squareProblems[problem](letter, min, max)
}

export function describeCardIdProblem(t: Messages, problem: CardIdProblem): string {
  return problem.code === 'taken'
    ? t.cardNumberProblems.taken(problem.id)
    : t.cardNumberProblems[problem.code](MAX_CARD_ID)
}

export function describeRefusal(t: Messages, reason: RefusalReason): string {
  switch (reason.code) {
    case 'unknown-card':
      return t.refusals[reason.code](reason.id)
    case 'already-entered':
    case 'not-entered':
      return t.refusals[reason.code](reason.number)
    case 'number-out-of-range':
      return t.refusals[reason.code](MAX_NUMBER)
    case 'hits-out-of-range':
      return t.refusals[reason.code](MIN_HITS, MAX_HITS)
    default:
      return t.refusals[reason.code]
  }
}

/** What the app asks before it goes on. */
export type Question =
  | { code: 'change-card' | 'add-card'; id: number }
  | { code: 'change-rule' }
  | { code: 'delete-card'; id: number; clearsMatch: boolean }
  | { code: 'new-match' }

export interface QuestionText {
  title: string
  message: string
  confirmLabel: string
}

export function describeQuestion({ questions }: Messages, question: Question): QuestionText {
  const discard = { message: questions.clearsMatch, confirmLabel: questions.saveAndStart }
  switch (question.code) {
    case 'change-card':
      return { title: questions.changeCard(question.id), ...discard }
    case 'add-card':
      return { title: questions.addCard(question.id), ...discard }
    case 'change-rule':
      return { title: questions.changeRule, ...discard }
    case 'delete-card':
      return {
        title: questions.deleteCard(question.id),
        message: question.clearsMatch
          ? questions.deleteIsFinalAndClearsMatch
          : questions.deleteIsFinal,
        confirmLabel: questions.confirmDelete,
      }
    case 'new-match':
      return {
        title: questions.newMatch,
        message: questions.newMatchClears,
        confirmLabel: questions.confirmNewMatch,
      }
  }
}
