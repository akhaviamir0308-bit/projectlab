import { fa, type FaKeys } from './fa'
import { en } from './en'
import type { Language } from '../core/types'

export type TranslationKeys = FaKeys

export function getTranslations(lang: Language): Record<FaKeys, string> {
  return lang === 'en' ? en : { ...fa }
}

export { fa, en }
