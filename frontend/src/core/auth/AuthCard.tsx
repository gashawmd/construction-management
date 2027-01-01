import type { ReactNode } from 'react'

export function AuthCard({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <main className="mx-auto mt-10 max-w-sm p-4">
      <h1 className="text-headline-lg">{title}</h1>
      {note && <p className="mt-1 text-body-md text-on-surface-variant">{note}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </main>
  )
}
