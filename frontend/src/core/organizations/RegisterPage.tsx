import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { api } from '../../services/apiClient'
import { AuthCard } from '../auth/AuthCard'
import { applyServerError } from '../auth/formErrors'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the company name'),
  location: z.string().trim().min(2, 'Enter the location'),
  phone: z.string().trim().min(7, 'Enter a phone number'),
  email: z.email('Enter a valid email'),
  admin: z.object({
    fullName: z.string().trim().min(1, 'Enter your name'),
    email: z.email('Enter a valid email'),
    username: z.string().trim().regex(/^[a-z0-9][a-z0-9._-]{2,29}$/i, 'Use 3-30 letters, numbers, dots or dashes').optional(),
    password: z.string().min(8, 'Use at least 8 characters'),
  }),
})
type Values = z.infer<typeof schema>

export function RegisterPage() {
  const [done, setDone] = useState(false)
  const [message, setMessage] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) })
  const errors = formState.errors

  const submit = handleSubmit(async (values) => {
    setMessage('')
    try {
      await api.post('/organizations', values)
      setDone(true)
    } catch (error) {
      setMessage(applyServerError(error, setError))
    }
  })

  if (done) {
    return (
      <AuthCard title="Waiting for verification">
        <NoticeBanner>
          Your company is registered. Its status may become Verified, Rejected or Information requested.
        </NoticeBanner>
        <Link className="text-body-md underline" to="/login">Back to sign in</Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Register your company">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormField label="Company name" error={errors.name?.message} {...register('name')} />
        <FormField label="Location" error={errors.location?.message} {...register('location')} />
        <FormField label="Company phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        <FormField label="Company email" type="email" error={errors.email?.message} {...register('email')} />
        <h2 className="text-headline-sm">First administrator</h2>
        <FormField label="Full name" error={errors.admin?.fullName?.message} {...register('admin.fullName')} />
        <FormField label="Your email" type="email"
          error={errors.admin?.email?.message} {...register('admin.email')} />
        <FormField label="Username (optional)" error={errors.admin?.username?.message}
          {...register('admin.username', { setValueAs: (v) => v || undefined })} />
        <FormField label="Password" type="password" autoComplete="new-password"
          error={errors.admin?.password?.message} {...register('admin.password')} />
        <Button type="submit" className="w-full" loading={formState.isSubmitting}>Register</Button>
      </form>
      <Link className="text-body-md underline" to="/login">Back to sign in</Link>
    </AuthCard>
  )
}
