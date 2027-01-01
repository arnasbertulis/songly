import { useId, useState } from 'react'
import { isFiltering } from '../songs/artistFilter'
import { MODES, type Mode } from '../songs/catalogues'
import { GAME_LENGTHS, type GameOptions } from '../storage/gameOptions'
import type { HighScores } from '../storage/progress'
import type { Settings } from '../storage/settings'
import { useText } from '../text/text'
import { ArtistsPanel } from '../ui/ArtistsPanel'
import { DifficultyChoice } from '../ui/DifficultyChoice'
import { Header, type HeaderControls } from '../ui/Header'
import { ChevronIcon } from '../ui/icons'
import { ModeLane } from '../ui/ModeLane'
import { usePressPause } from '../ui/usePressPause'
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
  onChoosingArtists,
  isReturning = false,
  previousBest,
}: StartScreenProps) {
  const text = useText()
  const suddenDeathRuleId = useId()
  const { isPaused } = usePressPause()
  const ignoresPresses = isReturning && isPaused
  const [isChoosingArtists, setIsChoosingArtists] = useState(false)
  const { length, endlessDifficulties, artists } = gameOptions
  const isNewPlayer = MODES.every((mode) => highScores[mode] === 0)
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

  function chooseArtists(isOpen: boolean) {
    setIsChoosingArtists(isOpen)
    onChoosingArtists?.(isOpen)
  }

  return (
    <>
      <Header {...headerControls} />
      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 content-center gap-10 px-5 pt-2 pb-16 sm:gap-12 short:gap-8 short:pb-8">
        <h1 className="sr-only">Songly</h1>
        {isNewPlayer && <p className="text-lg text-balance text-soft sm:text-xl">{text.intro}</p>}
        {MODES.map((mode) => (
          <ModeLane
            key={mode}
            mode={mode}
            name={text.modes[mode]}
            notes={notesFor(mode)}
            highScore={highScores[mode]}
            previousBest={previousBest?.mode === mode ? previousBest.score : undefined}
            isChosen={mode === settings.mode}
            isDisabled={isLoading}
            onStart={() => !ignoresPresses && onStart(mode)}
          />
        ))}
        <div className="grid gap-4">
          <fieldset
            disabled={isLoading}
            className={`-my-2 transition-opacity disabled:pointer-events-none disabled:opacity-50 ${ignoresPresses ? 'pointer-events-none' : ''}`}
          >
            <div className="-mx-2 flex flex-wrap items-baseline justify-between gap-x-4 text-2xl sm:text-3xl">
              <fieldset>
                <legend className="sr-only">{text.gameLength}</legend>
                <div className="flex gap-1 sm:gap-3">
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
                  describedBy={suddenDeathRuleId}
                  checked={settings.suddenDeath}
                  onChange={(suddenDeath) => onChangeSettings({ suddenDeath })}
                >
                  {text.suddenDeath}
                </WordChoice>
              </span>
              <button
                type="button"
                className="flex items-center gap-1 rounded-xl px-2 py-2 font-medium tracking-tight text-soft -outline-offset-1 transition-colors select-none hover:text-ink"
                onClick={() => chooseArtists(true)}
              >
                {hasArtistFilter ? text.chosenArtists : text.allArtists}
                <ChevronIcon />
              </button>
            </div>
            {length === 'endless' && (
              <DifficultyChoice
                chosen={endlessDifficulties}
                onChange={(chosen) => onChangeGameOptions({ endlessDifficulties: chosen })}
              />
            )}
            <p
              id={suddenDeathRuleId}
              className={`text-lg text-balance text-soft ${settings.suddenDeath ? '' : 'invisible'}`}
            >
              {text.suddenDeathRule}
            </p>
          </fieldset>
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
          onClose={() => chooseArtists(false)}
        />
      )}
    </>
  )
}
