import type { ReactNode } from 'react'
import { Button } from './Button'
import { EmptyState } from './EmptyState'

export type Column<T> = { key: string; header: string; render: (row: T) => ReactNode }

type Props<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  loading?: boolean
  error?: string
  emptyTitle?: string
  page?: number
  totalPages?: number
  onPageChange?: (page: number) => void
}

export function DataTable<T>({ columns, rows, rowKey, loading, error, emptyTitle = 'Nothing here yet', page = 1, totalPages = 1, onPageChange }: Props<T>) {
  if (error) return <p role="alert" className="rounded-md bg-error-container p-4 text-body-md text-on-error-container">{error}</p>
  if (!loading && rows.length === 0) return <EmptyState title={emptyTitle} />

  return (
    <div className="rounded-lg border border-outline-variant bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-body-md" aria-busy={loading}>
          <thead className="bg-surface-low">
            <tr>
              {columns.map((c) => <th key={c.key} scope="col" className="px-4 py-3 text-label-sm text-on-surface-variant">{c.header}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading
              ? [1, 2, 3].map((n) => (
                  <tr key={n} className="border-t border-outline-variant">
                    {columns.map((c) => <td key={c.key} className="px-4 py-3"><div className="skeleton h-4" /></td>)}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={rowKey(row)} className="border-t border-outline-variant">
                    {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.render(row)}</td>)}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {onPageChange && totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 border-t border-outline-variant p-3 text-body-sm">
          <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</Button>
          <span>Page {page} of {totalPages}</span>
          <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  )
}
