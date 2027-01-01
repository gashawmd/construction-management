import { createContext, useContext } from 'react'

export type CurrentUser = {
  id: string
  email: string | null
  username?: string | null
  mustChangePassword?: boolean
  fullName: string
  organization: { id: string; name: string; status: string } | null
  roles: string[]
  permissions: string[]
}

export type Auth = {
  user: CurrentUser | null
  loading: boolean
  failed: boolean
  login: (identifier: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs AuthProvider')
  return auth
}

// True if the user has any of the permissions. The server still checks every request.
export function usePermission(permission: string | string[]) {
  const { user } = useAuth()
  return [permission].flat().some((p) => user?.permissions.includes(p))
}
