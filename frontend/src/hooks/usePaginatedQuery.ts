import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../services/apiClient'

export function usePaginatedQuery<T>(key: string, path: string, filters: Record<string, unknown> = {}) {
  const filterKey = JSON.stringify(filters)
  const [state, setState] = useState({ page: 1, filterKey })
  // Changing a filter goes back to page 1.
  const page = state.filterKey === filterKey ? state.page : 1

  const query = useQuery({
    queryKey: [key, path, filters, page],
    queryFn: () => api.list<T>(path, { ...filters, page }),
    placeholderData: keepPreviousData,
  })

  return { ...query, page, setPage: (next: number) => setState({ page: next, filterKey }) }
}
