import { useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react'
import { useText } from '../text/text'
import { Button } from './Button'
import { VolumeIcon } from './icons'

type VolumeControlProps = {
  volume: number
  onChange: (volume: number) => void
}

export function VolumeControl({ volume, onChange }: VolumeControlProps) {
  const text = useText()
  const button = useRef<HTMLButtonElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const percent = `${Math.round(volume * 100)}%`

  function closeWhenFocusLeaves(event: FocusEvent) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false)
    }
  }

  function closeWithEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      setIsOpen(false)
      button.current?.focus()
    }
  }

  return (
    <div className="relative" onBlur={closeWhenFocusLeaves} onKeyDown={closeWithEscape}>
      {isOpen && (
        <div className="absolute top-full left-0 z-20 grid h-32 w-11 rounded-full bg-raised py-4 ring-2 ring-line ring-inset has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ink">
          <input
            type="range"
            autoFocus
            aria-label={text.volume}
            aria-valuetext={percent}
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(event) => onChange(event.target.valueAsNumber)}
            className="volume-slider size-full min-h-0 outline-none"
            style={{ '--level': percent } as CSSProperties}
          />
        </div>
      )}
      <Button
        ref={button}
        look="quiet"
        aria-label={text.volume}
        aria-expanded={isOpen}
        className="grid size-11 place-items-center p-0!"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setIsOpen(!isOpen)}
      >
        <VolumeIcon volume={volume} />
      </Button>
    </div>
  )
}
