import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuditPage } from '../core/audit/AuditPage'
import { ProfilePage } from '../core/users/ProfilePage'
import { api } from '../services/apiClient'

vi.mock('../core/auth/authContext', () => ({ useAuth: () => ({ user: { fullName: 'Old' } }) }))
vi.mock('../components/ui/toastContext', () => ({ useToast: () => vi.fn() }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const show = (page: ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>)

describe('audit log', () => {
  it('filters to the history of one record', async () => {
    const list = vi.spyOn(api, 'list').mockResolvedValue({
      data: [{ id: '1', createdAt: '2026-12-29T06:00:00Z', userId: 'u', userName: 'Abel', action: 'user.update', entityType: 'User', entityId: '7', before: null, after: null }],
      meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    })
    show(<AuditPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'History' }))
    await vi.waitFor(() => expect(list).toHaveBeenLastCalledWith('/audit-logs', expect.objectContaining({ entityType: 'User', entityId: '7' })))
  })
})

describe('profile', () => {
  it('sends only the new name', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({})
    show(<ProfilePage />)
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(() => expect(patch).toHaveBeenCalledWith('/me', { fullName: 'New' }))
  })
})
