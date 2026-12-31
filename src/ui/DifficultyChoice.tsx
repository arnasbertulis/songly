import { DIFFICULTIES, type Difficulty } from '../game/song'
import { useText } from '../text/text'
import { WordChoice } from './WordChoice'

type DifficultyChoiceProps = {
  chosen: Difficulty[]
  onChange: (chosen: Difficulty[]) => void
}

export function DifficultyChoice({ chosen, onChange }: DifficultyChoiceProps) {
  const text = useText()

  function toggle(toggled: Difficulty) {
    const remaining = DIFFICULTIES.filter(
      (difficulty) => chosen.includes(difficulty) !== (difficulty === toggled),
    )

    if (remaining.length > 0) {
      onChange(remaining)
    }
  }

  return (
    <fieldset>
      <legend className="sr-only">{text.difficultyChoice}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-lg sm:gap-x-6 sm:text-xl">
        {DIFFICULTIES.map((difficulty) => (
          <span key={difficulty} data-accent={difficulty}>
            <WordChoice
              type="checkbox"
              className="has-checked:text-accent-deep"
              checked={chosen.includes(difficulty)}
              onChange={() => toggle(difficulty)}
            >
              {text.difficulties[difficulty]}
            </WordChoice>
          </span>
        ))}
      </div>
    </fieldset>
  )
}
