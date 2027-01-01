import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusChip } from '../../components/ui/StatusChip'
import { useToast } from '../../components/ui/toastContext'
import { api } from '../../services/apiClient'
import { useAuth } from '../auth/authContext'
import { applyServerError } from '../auth/formErrors'
import type { Organization } from './types'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the company name'),
  location: z.string().trim().min(2, 'Enter the location'),
  phone: z.string().trim().min(7, 'Enter a phone number'),
  email: z.email('Enter a valid email'),
})
type Values = z.infer<typeof schema>

function ProfileForm({ organization }: { organization: Organization }) {
  const client = useQueryClient()
  const toast = useToast()
  const [message, setMessage] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization.name,
      location: organization.location ?? '',
      phone: organization.phone ?? '',
      email: organization.email ?? '',
    },
  })
  const asked = organization.status === 'INFORMATION_REQUESTED'

  const submit = handleSubmit(async (values) => {
    setMessage('')
    try {
      await api.patch(`/organizations/${organization.id}`, values)
      await client.invalidateQueries({ queryKey: ['organization'] })
      await client.invalidateQueries({ queryKey: ['me'] })
      toast('Saved', 'success')
    } catch (error) {
      setMessage(applyServerError(error, setError))
    }
  })

  return (
    <form noValidate onSubmit={submit} className="max-w-md space-y-4">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      {organization.statusReason && <NoticeBanner tone="warning">{organization.statusReason}</NoticeBanner>}
      <FormField label="Company name" error={formState.errors.name?.message} {...register('name')} />
      <FormField label="Location" error={formState.errors.location?.message} {...register('location')} />
      <FormField label="Phone" type="tel" error={formState.errors.phone?.message} {...register('phone')} />
      <FormField label="Email" type="email" error={formState.errors.email?.message} {...register('email')} />
      <Button type="submit" loading={formState.isSubmitting}>{asked ? 'Save and resubmit' : 'Save'}</Button>
    </form>
  )
}

export function OrganizationProfilePage() {
  const id = useAuth().user?.organization?.id
  const query = useQuery({
    queryKey: ['organization', id],
    queryFn: () => api.get<Organization>(`/organizations/${id}`),
    enabled: Boolean(id),
  })

  return (
    <div className="space-y-4">
      <PageHeader title="Organization"
        action={query.data && <StatusChip domain="verification" value={query.data.status} />} />
      {query.error && <NoticeBanner tone="error">{query.error.message}</NoticeBanner>}
      {query.data && <ProfileForm key={query.data.id} organization={query.data} />}
    </div>
  )
}
