import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from '../core/settings/SettingsPage'
import { api } from '../services/apiClient'

vi.mock('../core/auth/authContext', () => ({ useAuth: () => ({ user: { organization: { id: 'a' } } }) }))
vi.mock('../components/ui/toastContext', () => ({ useToast: () => vi.fn() }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('settings', () => {
  it('sends only the changed value', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ 'reminder.days': 3, 'auth.lockMinutes': 15 })
    const put = vi.spyOn(api, 'put').mockResolvedValue({})
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SettingsPage />
      </QueryClientProvider>,
    )
    fireEvent.change(await screen.findByLabelText(/Reminder days/), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await vi.waitFor(() => expect(put).toHaveBeenCalledWith('/settings', { 'reminder.days': 5 }))
  })
})
