import type { ReactNode } from 'react'
import { Modal } from './Modal'

type DialogProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, onClose, children }: DialogProps) {
  return (
    <Modal label={title} onClose={onClose} onClickOutside={onClose}>
      <h2 className="text-2xl font-medium">{title}</h2>
      {children}
    </Modal>
  )
}
