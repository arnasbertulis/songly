import { useState } from 'react'
import { isFiltering } from '../songs/artistFilter'
import { MODES, type Mode } from '../songs/catalogues'
import { GAME_LENGTHS, type GameOptions } from '../storage/gameOptions'
import type { HighScores } from '../storage/progress'
import type { Settings } from '../storage/settings'
import { useText } from '../text/text'
import { ArtistsPanel } from '../ui/ArtistsPanel'
import { DifficultyChoice } from '../ui/DifficultyChoice'
import { Header, type HeaderControls } from '../ui/Header'
import { ModeLane } from '../ui/ModeLane'
import { WordChoice } from '../ui/WordChoice'

export type StartProblem = 'offline' | 'noSongs'

type StartScreenProps = {
  headerControls: HeaderControls
  settings: Settings
  highScores: HighScores
  isLoading: boolean
  problem: StartProblem | undefined
  onChangeSettings: (changes: Partial<Settings>) => void
  gameOptions: GameOptions
  onChangeGameOptions: (changes: Partial<GameOptions>) => void
  onStart: (mode: Mode) => void
  onChoosingArtists?: (isOpen: boolean) => void
  isReturning?: boolean
  previousBest?: { mode: Mode; score: number }
}

export function StartScreen({
  headerControls,
  settings,
  highScores,
  isLoading,
  problem,
  onChangeSettings,
  gameOptions,
  onChangeGameOptions,
  onStart,
}: StartScreenProps) {
  const text = useText()
  const [isChoosingArtists, setIsChoosingArtists] = useState(false)
  const { length, endlessDifficulties, artists } = gameOptions
  const hasArtistFilter = MODES.some((mode) => isFiltering(artists[mode]))

  function notesFor(mode: Mode): string[] {
    if (isLoading && mode === settings.mode) {
      return [text.loadingSongs]
    }

    const { rule, names } = artists[mode]

    return [
      ...(isFiltering(artists[mode]) ? [text.artistSummary(rule, names.length)] : []),
      ...(highScores[mode] > 0 ? [text.highScore(highScores[mode])] : []),
    ]
  }

  return (
    <>
      <Header {...headerControls} />
      <main className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-10 px-5 pt-2 pb-16 sm:gap-12 short:gap-8 short:pb-8">
        <h1 className="sr-only">Songly</h1>
        {MODES.map((mode) => (
          <ModeLane
            key={mode}
            mode={mode}
            name={text.modes[mode]}
            notes={notesFor(mode)}
            highScore={highScores[mode]}
            isChosen={mode === settings.mode}
            isDisabled={isLoading}
            onStart={() => onStart(mode)}
          />
        ))}
        <div className="grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 text-2xl sm:text-3xl">
            <fieldset>
              <legend className="sr-only">{text.gameLength}</legend>
              <div className="flex gap-5 sm:gap-7">
                {GAME_LENGTHS.map((option) => (
                  <WordChoice
                    key={option}
                    type="radio"
                    name="length"
                    checked={option === length}
                    onChange={() => onChangeGameOptions({ length: option })}
                  >
                    {text.gameLengths[option]}
                  </WordChoice>
                ))}
              </div>
            </fieldset>
            <span data-accent="impossible">
              <WordChoice
                type="switch"
                className="has-checked:text-accent-deep"
                checked={settings.suddenDeath}
                onChange={(suddenDeath) => onChangeSettings({ suddenDeath })}
              >
                {text.suddenDeath}
              </WordChoice>
            </span>
            <button
              type="button"
              className="rounded-lg font-medium tracking-tight outline-offset-4 select-none"
              onClick={() => setIsChoosingArtists(true)}
            >
              {hasArtistFilter ? text.chosenArtists : text.allArtists}
            </button>
          </div>
          {length === 'endless' && (
            <DifficultyChoice
              chosen={endlessDifficulties}
              onChange={(chosen) => onChangeGameOptions({ endlessDifficulties: chosen })}
            />
          )}
          {problem && (
            <p role="alert" className="text-lg">
              {problem === 'noSongs' ? text.noMatchingSongs : text.songsFailed}
            </p>
          )}
        </div>
      </main>
      {isChoosingArtists && (
        <ArtistsPanel
          initialMode={settings.mode}
          filters={artists}
          onChange={(filters) => onChangeGameOptions({ artists: filters })}
          onClose={() => setIsChoosingArtists(false)}
        />
      )}
    </>
  )
}
