import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { AuthCard } from './AuthCard'
import { useAuth } from './authContext'
import { applyServerError } from './formErrors'

const schema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
})
type Values = z.infer<typeof schema>

export function LoginPage() {
  const { user, login } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [message, setMessage] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  if (user) return <Navigate to={from} replace />

  const submit = handleSubmit(async ({ identifier, password }) => {
    setMessage('')
    try {
      await login(identifier, password)
    } catch (error) {
      setMessage(applyServerError(error, setError))
    }
  })

  return (
    <AuthCard title="Sign in" note="Construction Workforce & Project Management">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormField label="Username or email" autoComplete="username"
          error={formState.errors.identifier?.message} {...register('identifier')} />
        <FormField label="Password" type="password" autoComplete="current-password"
          error={formState.errors.password?.message} {...register('password')} />
        <Button type="submit" className="w-full" loading={formState.isSubmitting}>Sign in</Button>
      </form>
      <p className="flex justify-between text-body-md">
        <Link className="underline" to="/forgot-password">Forgot password?</Link>
        <Link className="underline" to="/register">Register company</Link>
      </p>
    </AuthCard>
  )
}
