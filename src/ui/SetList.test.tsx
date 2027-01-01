import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { startGame } from '../game/game'
import { createTestSong } from '../testSong'
import { SetList } from './SetList'

test('an endless game shows the last five songs, even when a song comes back', () => {
  const songs = [1, 2, 3, 1, 2, 3, 1, 2, 3].map((id) => createTestSong({ id }))
  const game = startGame(songs, { suddenDeath: false, isEndless: true })
  const { rerender } = render(<SetList game={game} onVisit={() => undefined} />)

  for (const roundIndex of songs.keys()) {
    rerender(<SetList game={{ ...game, roundIndex }} onVisit={() => undefined} />)
  }

  expect(screen.getAllByRole('listitem')).toHaveLength(5)
  expect(screen.getByText('Song 9')).toBeInTheDocument()
})
