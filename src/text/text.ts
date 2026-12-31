import { createContext, useContext } from 'react'
import type { Language } from '../storage/settings'
import { en, type Text } from './en'
import { lt } from './lt'

export const TEXTS: Record<Language, Text> = { en, lt }

export const TextContext = createContext<Text>(en)

export function useText(): Text {
  return useContext(TextContext)
}
