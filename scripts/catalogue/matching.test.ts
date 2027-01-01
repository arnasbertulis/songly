import { expect, test } from 'vitest'
import {
  findMatch,
  recordingKey,
  removeDuplicates,
  removeRemasterLabel,
  songKey,
  type AppleSong,
} from './matching.ts'

function appleSong(trackId: number, artistName: string, trackName: string): AppleSong {
  return { trackId, trackName, artistId: 1, artistName, previewUrl: 'https://example.com/a.m4a' }
}

test('prefers the original over a remix', () => {
  const match = findMatch({ artist: 'The Weeknd', title: 'Blinding Lights' }, [
    appleSong(1, 'The Weeknd & ROSALÍA', 'Blinding Lights (Remix)'),
    appleSong(2, 'The Weeknd', 'Blinding Lights'),
  ])

  expect(match?.trackId).toBe(2)
})

test('keeps a remix when the remix is the popular version', () => {
  const match = findMatch({ artist: 'Elton John', title: 'Cold Heart - PNAU Remix' }, [
    appleSong(1, 'Elton John & Dua Lipa', 'Cold Heart (PNAU Remix)'),
  ])

  expect(match?.trackId).toBe(1)
})

test('rejects a song by another artist with the same words', () => {
  const match = findMatch({ artist: 'Antis', title: 'Nauji metai' }, [
    appleSong(1, 'RIELL', 'Antis'),
    appleSong(2, 'Mantis', 'Nauji metai'),
  ])

  expect(match).toBeUndefined()
})

test('rejects songs without a preview', () => {
  const song = { ...appleSong(1, 'Foje', 'Laužo šviesa'), previewUrl: undefined }

  expect(findMatch({ artist: 'Foje', title: 'Laužo šviesa' }, [song])).toBeUndefined()
})

test('ignores accents, featured artists and remaster labels', () => {
  expect(songKey({ artist: 'Beyoncé', title: 'Halo (w/ Someone)' })).toBe(
    songKey({ artist: 'Beyonce', title: 'Halo - 2011 Remaster' }),
  )
})

test('removes remaster labels from titles', () => {
  expect(removeRemasterLabel('Dreams (2004 Remaster)')).toBe('Dreams')
  expect(removeRemasterLabel('Bohemian Rhapsody - Remastered 2011')).toBe('Bohemian Rhapsody')
})

test('removes duplicates without changing the order', () => {
  const first = { artist: 'The Weeknd', title: 'Blinding Lights' }
  const second = { artist: 'Post Malone', title: 'Sunflower' }

  expect(removeDuplicates([first, second, { ...first, title: 'Blinding lights' }])).toEqual([
    first,
    second,
  ])
})

test('accepts a subtitle when nothing matches exactly', () => {
  const match = findMatch({ artist: 'Post Malone', title: 'Sunflower' }, [
    appleSong(1, 'Post Malone & Swae Lee', 'Sunflower (Remix)'),
    appleSong(2, 'Post Malone & Swae Lee', 'Sunflower (Spider-Man: Into the Spider-Verse)'),
  ])

  expect(match?.trackId).toBe(2)
})

test('prefers an exact title over one with a subtitle', () => {
  const match = findMatch({ artist: 'Taylor Swift', title: 'Red' }, [
    appleSong(1, 'Taylor Swift', "Red (Taylor's Version)"),
    appleSong(2, 'Taylor Swift', 'Red'),
  ])

  expect(match?.trackId).toBe(2)
})

test('rejects a different kind of version', () => {
  const match = findMatch({ artist: 'Tame Impala', title: 'Dracula - JENNIE Remix' }, [
    appleSong(1, 'Tame Impala', 'Dracula (with JENNIE) [Instrumental]'),
    appleSong(2, 'Tame Impala', 'Dracula (JENNIE Remix) [Instrumental]'),
    appleSong(3, 'Tame Impala', 'Dracula'),
  ])

  expect(match).toBeUndefined()
})

test.each([
  [
    'Calvin Harris',
    'We Found Love (feat. Rihanna)',
    'Rihanna',
    'We Found Love (feat. Calvin Harris)',
  ],
  [
    'Mark Ronson',
    'Valerie (feat. Amy Winehouse)',
    'Mark Ronson featuring Amy Winehouse',
    'Valerie',
  ],
  [
    "Kungs & Cookin' On 3 Burners",
    'This Girl',
    'Kungs',
    "This Girl (Kungs vs Cookin' On 3 Burners)",
  ],
  ['Peggy Gou', '(It Goes Like) Nanana', 'Peggy Gou', '(It Goes Like) Nanana (Edit)'],
])(
  'recognises %s - %s as the same recording as %s - %s',
  (artist, title, otherArtist, otherTitle) => {
    expect(recordingKey(appleSong(1, artist, title))).toBe(
      recordingKey(appleSong(2, otherArtist, otherTitle)),
    )
  },
)

test.each([
  ['Lil Nas X', 'Old Town Road', 'Lil Nas X', 'Old Town Road (Remix)'],
  ['Taylor Swift', 'Style', 'Taylor Swift', "Style (Taylor's Version)"],
  ['OneRepublic', 'Apologize', 'Timbaland', 'Apologize (feat. OneRepublic)'],
])('keeps %s - %s apart from %s - %s', (artist, title, otherArtist, otherTitle) => {
  expect(recordingKey(appleSong(1, artist, title))).not.toBe(
    recordingKey(appleSong(2, otherArtist, otherTitle)),
  )
})
