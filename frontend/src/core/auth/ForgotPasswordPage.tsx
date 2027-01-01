import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { api } from '../../services/apiClient'
import { AuthCard } from './AuthCard'
import { applyServerError } from './formErrors'

const schema = z.object({ email: z.email('Enter a valid email') })
type Values = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [message, setMessage] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async (values) => {
    setMessage('')
    try {
      await api.post('/auth/password-reset', values)
      setSent(true)
    } catch (error) {
      setMessage(applyServerError(error, setError))
    }
  })

  return (
    <AuthCard title="Reset password" note="We send a single-use link if the account exists.">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      {sent ? (
        <NoticeBanner tone="success">If the account exists, a reset link has been sent.</NoticeBanner>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <FormField label="Email" type="email" error={formState.errors.email?.message} {...register('email')} />
          <Button type="submit" className="w-full" loading={formState.isSubmitting}>Send link</Button>
        </form>
      )}
      <p className="text-body-sm text-on-surface-variant">No email on your account? Ask your Organization Administrator for a temporary password.</p>
      <Link className="text-body-md underline" to="/login">Back to sign in</Link>
    </AuthCard>
  )
}
