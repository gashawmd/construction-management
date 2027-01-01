import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EditUserForm } from '../core/users/EditUserForm'
import { api } from '../services/apiClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('role assignment', () => {
  it('adds a role without replacing the others', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({})
    render(
      <QueryClientProvider client={new QueryClient()}>
        <EditUserForm
          user={{ id: '1', fullName: 'Test', email: 't@test.local', status: 'ACTIVE', roles: ['PO'] }}
          roles={[{ code: 'PO', name: 'Procurement Officer' }, { code: 'FO', name: 'Finance Officer' }]}
          onDone={() => {}}
        />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByLabelText('Finance Officer'))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(() => expect(post).toHaveBeenCalledWith('/users/1/roles', { add: ['FO'], remove: [] }))
    expect(patch).not.toHaveBeenCalled()
  })
})
