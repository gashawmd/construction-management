import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ForgotPasswordPage } from '../core/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../core/auth/ResetPasswordPage'
import { RegisterPage } from '../core/organizations/RegisterPage'
import { api } from '../services/apiClient'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
const show = (page: React.ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>)

describe('public pages', () => {
  it('shows Link expired without a token', () => {
    show(<ResetPasswordPage />)
    expect(screen.getByText('Link expired')).toBeTruthy()
  })

  it('confirms a reset request', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    show(<ForgotPasswordPage />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@test.local' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send link' }))
    expect(await screen.findByText(/a reset link has been sent/)).toBeTruthy()
    expect(post).toHaveBeenCalledWith('/auth/password-reset', { email: 'a@test.local' })
  })

  it('does not register an empty form', async () => {
    const post = vi.spyOn(api, 'post')
    show(<RegisterPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Register' }))
    expect(await screen.findByText('Enter the company name')).toBeTruthy()
    expect(post).not.toHaveBeenCalled()
  })
})
