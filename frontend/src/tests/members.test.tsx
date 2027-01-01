import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddMemberForm } from '../core/users/AddMemberForm'
import { api } from '../services/apiClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('add member', () => {
  it('sends responsibilities and blocks PM for a user without that role', async () => {
    vi.spyOn(api, 'list').mockResolvedValue({
      data: [{ id: 'u1', fullName: 'Sara', roles: ['SS'] }],
      meta: { page: 1, pageSize: 100, total: 1, totalPages: 1 },
    })
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AddMemberForm projectId="p1" onDone={() => {}} />
      </QueryClientProvider>,
    )
    await screen.findByRole('option', { name: /Sara/ })
    fireEvent.change(screen.getByLabelText('User'), { target: { value: 'u1' } })
    expect((screen.getByLabelText('Project Manager') as HTMLInputElement).disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Site Supervisor'))
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith('/projects/p1/members', {
        userId: 'u1', responsibilities: ['SITE_SUPERVISOR'],
      }),
    )
  })
})
