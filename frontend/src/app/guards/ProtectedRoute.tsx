import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { ChangeTemporaryPassword } from '../../core/auth/ChangeTemporaryPassword'
import { useAuth } from '../../core/auth/authContext'

export function ProtectedRoute() {
  const { user, loading, failed } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <p className="p-6">Loading…</p>
  if (failed) return <NoticeBanner tone="error">Cannot reach the server. Reload to try again.</NoticeBanner>
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />
  if (user.mustChangePassword) return <ChangeTemporaryPassword />
  return <Outlet />
}
