import { useRef } from 'react'
import type { PreviewAudio } from '../audio/usePreviewAudio'
import { useText } from '../text/text'

type RoundMessagesProps = {
  wrongGuess: string | undefined
  hint: string | undefined
  reservesHint: boolean
  audioStatus: PreviewAudio['status']
  onRetry: () => void
}

export function RoundMessages({
  wrongGuess,
  hint,
  reservesHint,
  audioStatus,
  onRetry,
}: RoundMessagesProps) {
  const text = useText()
  const messages = useRef<HTMLDivElement>(null)

  function retry() {
    messages.current?.focus()
    onRetry()
  }

  return (
    <div
      ref={messages}
      role="status"
      tabIndex={-1}
      className={`mt-3 rounded-lg text-center text-lg text-balance in-searching:opacity-0 sideways:mt-2 ${reservesHint ? 'min-h-14 sm:min-h-7' : 'min-h-7'}`}
    >
      {wrongGuess && <div>{wrongGuess}</div>}
      {audioStatus === 'loading' && <div>{text.loadingAudio}</div>}
      {audioStatus === 'failed' && (
        <div>
          {text.audioFailed}{' '}
          <button type="button" className="font-medium underline" onClick={retry}>
            {text.tryAgain}
          </button>
        </div>
      )}
      {hint && !wrongGuess && audioStatus === 'ready' && (
        <div
          key={hint}
          className="text-soft transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0"
        >
          {hint}
        </div>
      )}
    </div>
  )
}
