import type { Song, StoredSong } from '../game/song'
import { addPerformers } from './performers'

export const MODES = ['global', 'lithuanian'] as const

export type Mode = (typeof MODES)[number]

const catalogues = new Map<Mode, Song[]>()

export async function loadCatalogue(mode: Mode): Promise<Song[]> {
  const { default: songs } =
    mode === 'global' ? await import('./global.json') : await import('./lithuanian.json')
  const catalogue = catalogues.get(mode) ?? addPerformers(songs as StoredSong[])

  catalogues.set(mode, catalogue)
  return catalogue
}
