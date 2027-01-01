import { Outlet } from 'react-router-dom'
import { EmptyState } from '../../components/ui/EmptyState'
import { usePermission } from '../../core/auth/authContext'

export function RequirePermission({ permission }: { permission: string | string[] }) {
  if (usePermission(permission)) return <Outlet />
  return <EmptyState title="Access denied" message="You do not have permission to open this page." />
}
