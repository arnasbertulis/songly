import type { Song } from './game/song'

export function createTestSong(details: Partial<Song> = {}): Song {
  return {
    id: 1,
    title: 'Laužo šviesa',
    artist: 'Foje',
    artistId: 1,
    country: 'lt',
    difficulty: 'easy',
    cover: 'cover.jpg',
    performers: ['Foje'],
    ...details,
  }
}
