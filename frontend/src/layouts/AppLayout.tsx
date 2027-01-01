import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { NoticeBanner } from '../components/ui/NoticeBanner'
import { useAuth } from '../core/auth/authContext'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const status = user?.organization?.status
  const { pathname } = useLocation()
  // An unverified organization keeps only Home and its own profile.
  const unverified = Boolean(status && status !== 'VERIFIED')
  const permissions = (user?.permissions ?? []).filter((p) => !unverified || p === 'organization.profile.manage')

  return (
    <div className="min-h-screen md:pl-64">
      <Sidebar permissions={new Set(permissions)} open={open} onNavigate={() => setOpen(false)} />
      {open && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      <header className="flex items-center justify-between gap-3 border-b border-outline-variant bg-surface px-6 py-3">
        <Button variant="secondary" className="md:hidden" onClick={() => setOpen(true)}>Menu</Button>
        <Link to="/profile" className="ml-auto text-body-md underline">{user?.fullName}</Link>
        <Button variant="secondary" onClick={() => void logout()}>Log out</Button>
      </header>

      <main className="p-(--page-margin)">
        {unverified && status && (
          <NoticeBanner tone="warning">
            Your organization is {status.toLowerCase().replace('_', ' ')}. Business pages are unavailable.
          </NoticeBanner>
        )}
        {unverified && !['/', '/admin/organization'].includes(pathname) ? (
          <EmptyState title="Unavailable" message="This page opens after your organization is verified." />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  )
}
