import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { makeSearchable } from '../songs/search'
import { createTestSong } from '../testSong'
import { SearchBox } from './SearchBox'

const songs = ['Laužo šviesa', 'Laužo dainos', 'Kitoks pasaulis'].map((title, index) =>
  createTestSong({ id: index + 1, title }),
)

function stubPointer(pointer: 'fine' | 'coarse') {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === `(pointer: ${pointer})` }))
}

beforeEach(() => stubPointer('fine'))

function renderSearch() {
  const onGuess = vi.fn()
  render(<SearchBox songs={makeSearchable(songs)} wrongGuessIds={[]} onGuess={onGuess} />)
  return onGuess
}

test('clicking a song guesses it and clears the search', async () => {
  const onGuess = renderSearch()
  await userEvent.type(screen.getByRole('combobox'), 'lauzo')
  await userEvent.click(screen.getByRole('option', { name: /šviesa/ }))

  expect(onGuess).toHaveBeenCalledWith(songs[0])
  expect(screen.getByRole('combobox')).toHaveValue('')
})

test('the arrow keys and Enter guess a song', async () => {
  const onGuess = renderSearch()
  await userEvent.type(screen.getByRole('combobox'), 'foje{ArrowDown}{ArrowDown}{ArrowUp}{Enter}')

  expect(onGuess).toHaveBeenCalledWith(songs[1])
})

test('clicking elsewhere hides the songs and clicking the search shows them again', async () => {
  renderSearch()
  const search = screen.getByRole('combobox')
  await userEvent.type(search, 'lauzo')
  await userEvent.click(document.body)

  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(search).not.toHaveFocus()
  expect(search).toHaveValue('lauzo')

  await userEvent.click(search)
  expect(screen.getByRole('listbox')).toBeVisible()
})

test('says when nothing matches', async () => {
  const onGuess = renderSearch()
  await userEvent.type(screen.getByRole('combobox'), 'abba{Enter}')

  expect(screen.getByRole('status')).toHaveTextContent('No songs match that')
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(onGuess).not.toHaveBeenCalled()
})

test('the message about no results has a place to be announced in beforehand', () => {
  renderSearch()

  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('guessing closes the keyboard of a phone but keeps the focus on a computer', async () => {
  renderSearch()
  const search = screen.getByRole('combobox')
  await userEvent.type(search, 'lauzo{Enter}')
  expect(search).toHaveFocus()

  stubPointer('coarse')
  await userEvent.type(search, 'lauzo')
  await userEvent.click(screen.getByRole('option', { name: /šviesa/ }))
  expect(search).not.toHaveFocus()
})
