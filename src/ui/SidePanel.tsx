import type { ReactNode } from 'react'
import { useText } from '../text/text'
import { Button } from './Button'
import { Modal } from './Modal'

type SidePanelProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

export function SidePanel({ title, onClose, children }: SidePanelProps) {
  const text = useText()

  return (
    <Modal label={title} place="side" onClose={onClose} onClickOutside={onClose}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-medium">{title}</h2>
        <Button look="quiet" className="-mr-3 px-3! py-2! text-base" onClick={onClose}>
          {text.close}
        </Button>
      </div>
      {children}
    </Modal>
  )
}
