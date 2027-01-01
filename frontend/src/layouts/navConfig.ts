// The single list of navigation links. Modules add their pages here.
type NavItem = { label: string; path: string; permission?: string | string[] }

export const NAV: { group?: string; items: NavItem[] }[] = [
  { items: [{ label: 'Home', path: '/' }] },
  { group: 'Planning', items: [
    { label: 'Projects', path: '/projects', permission: 'projects.view' },
    { label: 'Tasks & Schedule', path: '/tasks', permission: 'tasks.view' },
  ] },
  { group: 'Workforce', items: [
    { label: 'Workers', path: '/workers', permission: 'workers.view' },
    { label: 'Allocation', path: '/allocation', permission: 'assignments.view' },
    { label: 'Attendance', path: '/attendance', permission: 'attendance.view' },
    { label: 'Leave', path: '/leave', permission: 'leave.view' },
  ] },
  { group: 'Resources', items: [
    { label: 'Procurement', path: '/procurement', permission: 'procurement.view' },
    { label: 'Stock', path: '/stock', permission: 'stock.view' },
    { label: 'Expenses & Payments', path: '/finance', permission: 'expenses.view' },
  ] },
  { group: 'Monitoring', items: [
    { label: 'Progress & Delays', path: '/progress', permission: 'progress.view' },
    { label: 'Warnings', path: '/warnings', permission: 'warnings.view' },
    { label: 'Change Requests', path: '/changes', permission: 'changes.view' },
    { label: 'Risks & Actions', path: '/risks', permission: 'risks.view' },
  ] },
  { items: [
    { label: 'Reports', path: '/reports', permission: 'reports.view' },
  ] },
  { group: 'Administration', items: [
    { label: 'Users & Roles', path: '/admin/users', permission: 'users.manage' },
    { label: 'Audit Log', path: '/admin/audit', permission: 'audit.view' },
    { label: 'Settings', path: '/admin/settings', permission: ['settings.manage', 'platform.settings.manage'] },
    { label: 'Organization', path: '/admin/organization', permission: 'organization.profile.manage' },
    { label: 'Project Members', path: '/admin/members', permission: 'projects.members.manage' },
    { label: 'Organizations', path: '/platform/organizations', permission: 'platform.organizations.verify' },
  ] },
]
