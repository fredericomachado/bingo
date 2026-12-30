import { en, type Messages } from './en'
import { es } from './es'
import { fr } from './fr'
import type { Language } from './language'
import { ptBR } from './pt-BR'

export type { Messages }

export const MESSAGES: Record<Language, Messages> = { en, 'pt-BR': ptBR, es, fr }
