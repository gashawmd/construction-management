import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { ProtectedRoute } from '../app/guards/ProtectedRoute'
import { RequirePermission } from '../app/guards/RequirePermission'
import { AuthContext, type Auth, type CurrentUser } from '../core/auth/authContext'

afterEach(cleanup)

const user: CurrentUser = {
  id: '1', email: 'a@test.local', fullName: 'A', organization: null, roles: ['SS'], permissions: ['projects.view'],
}
const show = (current: CurrentUser | null, permission: string) => {
  const auth: Auth = { user: current, loading: false, failed: false, login: async () => {}, logout: async () => {} }
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/page']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route element={<RequirePermission permission={permission} />}>
              <Route path="/page" element={<p>Secret page</p>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('route guards', () => {
  it('sends a signed-out visitor to login', () => {
    show(null, 'projects.view')
    expect(screen.getByText('Login page')).toBeTruthy()
  })
  it('denies a page without the permission', () => {
    show(user, 'users.manage')
    expect(screen.getByText('Access denied')).toBeTruthy()
  })
  it('opens a permitted page', () => {
    show(user, 'projects.view')
    expect(screen.getByText('Secret page')).toBeTruthy()
  })
})
