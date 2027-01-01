import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { api, ApiError } from '../../services/apiClient'
import { AuthCard } from './AuthCard'
import { applyServerError } from './formErrors'

const schema = z
  .object({ password: z.string().min(8, 'Use at least 8 characters'), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Values = z.infer<typeof schema>

export function ResetPasswordPage() {
  const token = useSearchParams()[0].get('token')
  const [state, setState] = useState<'form' | 'done' | 'expired'>('form')
  const [message, setMessage] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async ({ password }) => {
    setMessage('')
    try {
      await api.post('/auth/password-reset', { token, password })
      setState('done')
    } catch (error) {
      if (error instanceof ApiError && error.fields?.token) setState('expired')
      else setMessage(applyServerError(error, setError))
    }
  })

  if (!token || state === 'expired') {
    return (
      <AuthCard title="Link expired" note="This reset link was already used or is too old.">
        <Link className="text-body-md underline" to="/forgot-password">Request a new link</Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="New password" note="The link works once and expires.">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      {state === 'done' ? (
        <NoticeBanner tone="success">Your password was changed. Sign in with the new one.</NoticeBanner>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <FormField label="New password" type="password" autoComplete="new-password"
            error={formState.errors.password?.message} {...register('password')} />
          <FormField label="Confirm password" type="password" autoComplete="new-password"
            error={formState.errors.confirm?.message} {...register('confirm')} />
          <Button type="submit" className="w-full" loading={formState.isSubmitting}>Save</Button>
        </form>
      )}
      <Link className="text-body-md underline" to="/login">Back to sign in</Link>
    </AuthCard>
  )
}
