import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Modal } from './Modal'

HTMLDialogElement.prototype.showModal = vi.fn()

test('Escape only closes the dialog that opened last', async () => {
  const closeFirst = vi.fn()
  const closeLast = vi.fn()
  const first = (
    <Modal label="First" onClose={closeFirst}>
      First
    </Modal>
  )
  const { rerender } = render(<>{first}</>)
  rerender(
    <>
      {first}
      <Modal label="Last" onClose={closeLast}>
        Last
      </Modal>
    </>,
  )

  await userEvent.keyboard('{Escape}')
  expect(closeLast).toHaveBeenCalledOnce()
  expect(closeFirst).not.toHaveBeenCalled()

  rerender(<>{first}</>)
  await userEvent.keyboard('{Escape}')
  expect(closeFirst).toHaveBeenCalledOnce()
})
