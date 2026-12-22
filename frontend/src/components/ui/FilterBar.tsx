import type { ReactNode } from 'react'

type Props = { search: string; onSearch: (value: string) => void; placeholder?: string; children?: ReactNode }

/** Search box plus any extra filters a page needs. */
export function FilterBar({ search, onSearch, placeholder = 'Search…', children }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        type="search"
        aria-label="Search"
        value={search}
        placeholder={placeholder}
        onChange={(e) => onSearch(e.target.value)}
        className="min-w-48 flex-1 rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md focus-visible:outline-2 focus-visible:outline-primary"
      />
      {children}
    </div>
  )
}
