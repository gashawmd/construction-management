import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode }

/** Side panel for viewing or editing a record without leaving the list. */
export function Drawer({ open, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog?.open) dialog?.showModal()
    if (!open && dialog?.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="animate-slide-in-right my-0 mr-0 ml-auto h-full max-h-none w-full max-w-md bg-surface p-6 text-on-surface shadow-xl backdrop:bg-black/40"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 id={titleId} className="text-headline-md">{title}</h2>
        <Button variant="secondary" onClick={onClose}>Close</Button>
      </div>
      {children}
    </dialog>
  )
}
