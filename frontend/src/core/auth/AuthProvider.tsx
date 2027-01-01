import { useEffect, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, setSessionEndHandler } from '../../services/apiClient'
import { AuthContext, type CurrentUser } from './authContext'

const ME = ['me']

async function fetchMe() {
  try {
    return await api.get<CurrentUser>('/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const me = useQuery({ queryKey: ME, queryFn: fetchMe })

  useEffect(() => {
    setSessionEndHandler(() => client.setQueryData(ME, null))
  }, [client])

  const login = async (identifier: string, password: string) => {
    await api.post('/auth/login', { identifier, password })
    await client.invalidateQueries({ queryKey: ME })
  }
  const logout = async () => {
    await api.post('/auth/logout')
    client.setQueryData(ME, null)
    client.removeQueries({ predicate: (q) => q.queryKey[0] !== ME[0] })
  }

  return (
    <AuthContext.Provider
      value={{ user: me.data ?? null, loading: me.isPending, failed: me.isError, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}
