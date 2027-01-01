import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../app/guards/ProtectedRoute'
import { AuthContext, type Auth } from '../core/auth/authContext'
import { CreateUserForm } from '../core/users/CreateUserForm'
import { api } from '../services/apiClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('password recovery', () => {
  it('blocks every page until a temporary password is changed', () => {
    const auth: Auth = {
      user: { id: '1', email: null, fullName: 'A', organization: null, roles: [], permissions: [], mustChangePassword: true },
      loading: false, failed: false, login: async () => {}, logout: async () => {},
    }
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter>
          <Routes><Route element={<ProtectedRoute />}><Route path="/" element={<p>Secret page</p>} /></Route></Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
    expect(screen.getByText('Change your password')).toBeTruthy()
    expect(screen.queryByText('Secret page')).toBeNull()
  })

  it('creates a user without email and shows the temporary password', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ temporaryPassword: 'Temp12345678' })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CreateUserForm roles={[]} onDone={() => {}} />
      </QueryClientProvider>,
    )
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Worker' } })
    fireEvent.change(screen.getByLabelText('Username or employee ID'), { target: { value: 'emp-001' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create user' }))
    expect(await screen.findByText('Temp12345678')).toBeTruthy()
    expect(post).toHaveBeenCalledWith('/users', { fullName: 'Worker', username: 'emp-001', roles: [] })
  })
})
