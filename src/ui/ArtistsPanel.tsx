import { useEffect, useMemo, useState } from 'react'
import { ARTIST_RULES, type ArtistFilter } from '../songs/artistFilter'
import { loadCatalogue, MODES, type Mode } from '../songs/catalogues'
import { normalise } from '../songs/normalise'
import { listArtists, type Artist } from '../songs/performers'
import { useText } from '../text/text'
import { Button } from './Button'
import { ChoiceGroup } from './ChoiceGroup'
import { CheckIcon, CrossIcon } from './icons'
import { SidePanel } from './SidePanel'

const MAX_RESULTS = 60

type ArtistsPanelProps = {
  initialMode: Mode
  filters: Record<Mode, ArtistFilter>
  onChange: (filters: Record<Mode, ArtistFilter>) => void
  onClose: () => void
}

export function ArtistsPanel({ initialMode, filters, onChange, onClose }: ArtistsPanelProps) {
  const text = useText()
  const [mode, setMode] = useState(initialMode)
  const { artists, hasFailed, retry } = useArtists(mode)
  const [query, setQuery] = useState('')
  const { rule, names } = filters[mode]
  const results = useMemo(() => {
    const words = normalise(query)

    return artists
      ?.filter(({ name }) => ` ${normalise(name)}`.includes(` ${words}`))
      .slice(0, MAX_RESULTS)
  }, [artists, query])

  function change(filter: ArtistFilter) {
    onChange({ ...filters, [mode]: filter })
  }

  function toggle(name: string) {
    change({
      rule,
      names: names.includes(name) ? names.filter((other) => other !== name) : [...names, name],
    })
  }

  return (
    <SidePanel title={text.artists} onClose={onClose}>
      <ChoiceGroup
        label={text.songChoice}
        options={MODES}
        value={mode}
        describe={(option) => text.modes[option]}
        onChange={setMode}
      />
      <ChoiceGroup
        label={text.artistRule}
        options={ARTIST_RULES}
        value={rule}
        describe={(option) => text.artistRules[option]}
        onChange={(newRule) => change({ rule: newRule, names })}
      />
      {rule !== 'all' && (
        <div className="flex min-h-0 flex-1 basis-80 flex-col gap-3">
          <input
            type="text"
            aria-label={text.findArtist}
            placeholder={text.findArtist}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded-full bg-canvas px-5 py-3 ring-2 ring-line outline-none ring-inset placeholder:text-soft focus:ring-3 focus:ring-ink"
          />
          {names.length > 0 && (
            <ul className="flex max-h-20 shrink-0 flex-wrap shorter:max-h-9 gap-1.5 overflow-auto text-base">
              {names.map((name) => (
                <li key={name} className="max-w-full">
                  <button
                    type="button"
                    aria-label={text.removeArtist(name)}
                    onClick={() => toggle(name)}
                    className="flex max-w-full items-center gap-1 rounded-full bg-accent py-1 pr-2 pl-3 font-medium text-on-accent -outline-offset-3"
                  >
                    <span className="truncate">{name}</span>
                    <CrossIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {hasFailed && (
            <div role="alert" className="grid justify-items-start gap-3">
              <p>{text.artistsFailed}</p>
              <Button onClick={retry}>{text.tryAgain}</Button>
            </div>
          )}
          <ul className="min-h-28 flex-1 basis-0 overflow-auto overscroll-contain">
            {results?.map(({ name, songCount }) => (
              <li key={name}>
                <label className="relative flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 select-none hover:bg-line has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ink">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    aria-label={name}
                    checked={names.includes(name)}
                    onChange={() => toggle(name)}
                  />
                  <span
                    aria-hidden
                    className="grid size-6 shrink-0 place-items-center rounded-lg text-transparent ring-2 ring-soft ring-inset peer-checked:bg-accent peer-checked:text-on-accent peer-checked:ring-accent"
                  >
                    <CheckIcon />
                  </span>
                  <span className="flex-1 truncate">{name}</span>
                  <span className="text-base whitespace-nowrap text-soft">
                    {text.songCount(songCount)}
                  </span>
                </label>
              </li>
            ))}
            {results?.length === 0 && <li className="px-3 py-2 text-soft">{text.noArtists}</li>}
          </ul>
          <p className="text-base text-soft">
            {names.length > 0 ? text.unrankedGame : text.noChosenArtists}
          </p>
        </div>
      )}
    </SidePanel>
  )
}

function useArtists(mode: Mode) {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState<{ mode: Mode; artists?: Artist[] }>()
  const current = loaded?.mode === mode ? loaded : undefined

  useEffect(() => {
    let isCurrent = true
    const finish = (artists?: Artist[]) => isCurrent && setLoaded({ mode, artists })

    loadCatalogue(mode).then(
      (songs) => finish(listArtists(songs)),
      () => finish(),
    )

    return () => {
      isCurrent = false
    }
  }, [mode, attempt])

  function retry() {
    setLoaded(undefined)
    setAttempt(attempt + 1)
  }

  return { artists: current?.artists, hasFailed: current && !current.artists, retry }
}
