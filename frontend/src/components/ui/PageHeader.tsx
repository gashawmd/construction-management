import type { ReactNode } from 'react'

type Props = { title: string; subtitle?: string; action?: ReactNode }

export function PageHeader({ title, subtitle, action }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-headline-lg">{title}</h1>
        {subtitle && <p className="text-body-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
