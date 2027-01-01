import { useAuth } from '../../core/auth/authContext'

export function HomePage() {
  const { user } = useAuth()
  return (
    <>
      <h1 className="text-headline-lg">Welcome, {user?.fullName}</h1>
      <p className="mt-2 text-body-md text-on-surface-variant">{user?.organization?.name ?? 'Platform'}</p>
    </>
  )
}
