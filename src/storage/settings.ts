import { MODES, type Mode } from '../songs/catalogues'

export const THEMES = ['light', 'dark'] as const
export const LANGUAGES = ['en', 'lt'] as const
export const INCREMENTS = [0.1, 0.5, 1, 2, 5] as const

export type Theme = (typeof THEMES)[number]
export type Language = (typeof LANGUAGES)[number]
export type Increment = (typeof INCREMENTS)[number]

export type Settings = {
  theme: Theme
  language: Language
  increment: Increment
  uniqueArtists: boolean
  mode: Mode
  suddenDeath: boolean
}

export function defaultSettings(): Settings {
  return {
    theme: 'dark',
    language: navigator.language.startsWith('lt') ? 'lt' : 'en',
    increment: 0.5,
    uniqueArtists: true,
    mode: 'global',
    suddenDeath: false,
  }
}

export function isSettings(value: unknown): value is Settings {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const settings = value as Settings
  return (
    THEMES.includes(settings.theme) &&
    LANGUAGES.includes(settings.language) &&
    INCREMENTS.includes(settings.increment) &&
    MODES.includes(settings.mode) &&
    typeof settings.uniqueArtists === 'boolean' &&
    typeof settings.suddenDeath === 'boolean'
  )
}
