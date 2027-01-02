import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react'
import type { Song } from '../game/song'
import { searchSongs, type SearchableSong } from '../songs/search'
import { useText } from '../text/text'
import { Cover } from './Cover'

const MAX_RESULTS = 50

type SearchBoxProps = {
  inputRef?: Ref<HTMLInputElement>
  songs: SearchableSong[]
  wrongGuessIds: number[]
  onGuess: (song: Song) => void
  onDismiss?: () => void
}

export function SearchBox({ inputRef, songs, wrongGuessIds, onGuess, onDismiss }: SearchBoxProps) {
  const text = useText()
  const listId = useId()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDismissed, setIsDismissed] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const results = searchSongs(songs, query).slice(0, MAX_RESULTS)
  const isOpen = query.trim() !== '' && !isDismissed
  const hasResults = results.length > 0
  const optionId = (index: number) => `${listId}-${index}`

  const dismissOutside = useEffectEvent(({ target }: PointerEvent) => {
    if (target instanceof Node && !container.current?.contains(target)) {
      setIsDismissed(true)
      leaveInput()
      onDismiss?.()
    }
  })

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const onPointerDown = (event: PointerEvent) => dismissOutside(event)

    addEventListener('pointerdown', onPointerDown)

    return () => removeEventListener('pointerdown', onPointerDown)
  }, [isOpen])

  function leaveInput() {
    container.current?.querySelector('input')?.blur()
  }

  function search(newQuery: string) {
    setQuery(newQuery)
    setIsDismissed(false)
    setActiveIndex(0)
  }

  function guess(song: Song | undefined) {
    if (song) {
      search('')
      onGuess(song)

      if (hasTouchKeyboard()) {
        leaveInput()
      }
    }
  }

  function moveActive(step: number) {
    const index = Math.min(Math.max(activeIndex + step, 0), results.length - 1)
    setActiveIndex(index)
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' })
  }

  function handleKey(event: KeyboardEvent) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        return moveActive(1)
      case 'ArrowUp':
        event.preventDefault()
        return moveActive(-1)
      case 'Enter':
        event.preventDefault()
        return guess(results[activeIndex])
      case 'Tab':
        return setIsDismissed(true)
      case 'Escape':
        return search('')
    }
  }

  return (
    <div ref={container} className="relative">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={text.search}
        aria-expanded={isOpen && hasResults}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && hasResults ? optionId(activeIndex) : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={text.search}
        value={query}
        onChange={(event) => search(event.target.value)}
        onFocus={() => setIsDismissed(false)}
        onClick={() => setIsDismissed(false)}
        onKeyDown={handleKey}
        className="h-11 w-full rounded-full bg-field px-5 text-center text-ellipsis caret-accent-deep outline-none transition-colors placeholder:text-soft hover:bg-field-active focus:bg-field-active"
      />
      {isOpen && (
        <ul
          id={listId}
          role="listbox"
          hidden={!hasResults}
          aria-label={text.search}
          className="thin-scrollbar absolute inset-x-2 top-full z-10 mt-1.5 max-h-60 snap-y snap-mandatory overflow-auto overscroll-contain sm:max-h-24 sm:tall:max-h-36 sm:taller:max-h-48 sm:tallest:max-h-60 sideways:max-h-36"
        >
          {results.map((song, index) => (
            <li
              key={song.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => setActiveIndex(index)}
              onClick={() => guess(song)}
              className={`flex cursor-pointer items-center h-12 snap-start gap-3 rounded-2xl px-3 select-none ${index === activeIndex ? 'bg-field' : ''}`}
            >
              <Cover
                song={song}
                size={100}
                isLazy
                className="size-10 shrink-0 rounded-lg bg-line"
              />
              <div className="min-w-0">
                <p
                  className={`truncate text-lg leading-5 ${wrongGuessIds.includes(song.id) ? 'line-through' : ''}`}
                >
                  {song.title}
                </p>
                <p className="truncate text-base leading-4.5 text-soft">{song.artist}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div role="status" className="absolute inset-x-2 top-full text-center text-soft">
        {isOpen && !hasResults && <p className="pt-4.5">{text.noResults}</p>}
      </div>
    </div>
  )
}

function hasTouchKeyboard(): boolean {
  return matchMedia('(pointer: coarse)').matches
}
