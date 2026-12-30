import { expect, test } from 'vitest'
import { parseCuratedList } from './curatedList.ts'

test('reads one song per line', () => {
  expect(parseCuratedList('easy | Foje | Laužo šviesa\n\nhard | Antis | Alyvos\n')).toEqual([
    { difficulty: 'easy', artist: 'Foje', title: 'Laužo šviesa' },
    { difficulty: 'hard', artist: 'Antis', title: 'Alyvos' },
  ])
})

test('points out a line with an unknown difficulty', () => {
  expect(() => parseCuratedList('eazy | Foje | Laužo šviesa')).toThrow('eazy | Foje')
})
