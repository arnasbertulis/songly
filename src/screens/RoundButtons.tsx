import { useText } from '../text/text'
import { Button } from '../ui/Button'

type RoundButtonsProps = {
  increment: number
  unlockCost: number
  canUnlock: boolean
  canPlay: boolean
  isPlaying: boolean
  isPaused: boolean
  playLabel: string
  skipLabel: string
  onUnlock: () => void
  onTogglePlaying: () => void
  onSkip: () => void
}

export function RoundButtons({
  increment,
  unlockCost,
  canUnlock,
  canPlay,
  isPlaying,
  isPaused,
  playLabel,
  skipLabel,
  onUnlock,
  onTogglePlaying,
  onSkip,
}: RoundButtonsProps) {
  const text = useText()

  return (
    <div
      className={`mx-auto mt-6 grid w-full max-w-120 grid-cols-[1fr_auto_1fr] items-center gap-3 max-[22.5rem]:gap-2 text-lg transition-opacity delay-300 duration-200 in-searching:invisible in-searching:opacity-0 in-searching:delay-0 max-[20rem]:grid-cols-2 sm:gap-4 sideways:mx-0 sideways:mt-3 sideways:w-auto sideways:grid-cols-[auto_auto_auto] sideways:gap-2 ${isPaused ? 'pointer-events-none' : ''}`}
    >
      <Button
        look="word"
        className="grid min-h-11 content-center justify-items-center justify-self-end px-3! py-0! leading-5 whitespace-nowrap tabular-nums max-[22.5rem]:px-2! max-[20rem]:px-1! sm:px-4!"
        aria-label={text.unlockMore(increment, unlockCost)}
        disabled={!canUnlock}
        onClick={onUnlock}
      >
        <span>+{text.seconds(increment)}</span>
        {unlockCost > 0 && (
          <span className="text-sm leading-4 text-soft">{text.cost(unlockCost)}</span>
        )}
      </Button>
      <Button
        look="main"
        className="relative h-10 w-26 px-0! py-0! after:absolute after:inset-x-0 after:-inset-y-0.5 max-[20rem]:order-first max-[20rem]:col-span-2 max-[20rem]:justify-self-center sm:w-28"
        aria-label={isPlaying ? text.stop : playLabel}
        disabled={!canPlay}
        onClick={onTogglePlaying}
      >
        {isPlaying ? text.stop : text.play}
      </Button>
      <Button
        look="quiet"
        className="min-h-11 justify-self-start px-3! py-0! whitespace-nowrap max-[22.5rem]:px-2! max-[20rem]:px-1! sm:px-4!"
        onClick={onSkip}
      >
        {skipLabel}
      </Button>
    </div>
  )
}
