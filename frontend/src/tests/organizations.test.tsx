import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DecisionForm } from '../core/organizations/DecisionForm'
import { api } from '../services/apiClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const organization = {
  id: 'o1', name: 'New Builders', location: null, phone: null, email: null, status: 'PENDING', statusReason: null,
}
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DecisionForm organization={organization} onDone={() => {}} />
    </QueryClientProvider>,
  )

describe('organization decision', () => {
  it('needs a reason to reject', () => {
    const post = vi.spyOn(api, 'post')
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(screen.getByText('Give a reason')).toBeTruthy()
    expect(post).not.toHaveBeenCalled()
  })

  it('sends the request with its reason', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    show()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Send your license' } })
    fireEvent.click(screen.getByRole('button', { name: 'Request information' }))
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith('/organizations/o1/verification', {
        decision: 'INFORMATION_REQUESTED', reason: 'Send your license',
      }),
    )
  })
})
