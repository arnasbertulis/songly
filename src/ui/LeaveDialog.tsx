import { useText } from '../text/text'
import { Button } from './Button'
import { Dialog } from './Dialog'

type LeaveDialogProps = {
  title: string
  warning: string
  leaveLabel: string
  onLeave: () => void
  onStay: () => void
}

export function LeaveDialog({ title, warning, leaveLabel, onLeave, onStay }: LeaveDialogProps) {
  const text = useText()

  return (
    <Dialog title={title} onClose={onStay}>
      <p className="text-soft">{warning}</p>
      <div className="flex flex-wrap gap-3">
        <Button look="main" onClick={onStay}>
          {text.keepPlaying}
        </Button>
        <Button onClick={onLeave}>{leaveLabel}</Button>
      </div>
    </Dialog>
  )
}
