import type { ReactNode } from 'react'

type Props = { title: string; message?: string; action?: ReactNode }

export function EmptyState({ title, message, action }: Props) {
  return (
    <div className="rounded-lg border border-dashed border-outline-variant bg-surface p-8 text-center">
      <h3 className="text-headline-sm text-on-surface">{title}</h3>
      {message && <p className="mt-1 text-body-md text-on-surface-variant">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
