// TEMPORARY: delete when Phase 1 loads the real user and permissions from the server.
export const DEMO_ROLES = {
  'Project Manager': ['dashboard.view', 'projects.view', 'tasks.view', 'workers.view', 'assignments.view', 'attendance.view', 'leave.view', 'procurement.view', 'stock.view', 'expenses.view', 'progress.view', 'warnings.view', 'changes.view', 'risks.view', 'reports.view'],
  'Site Supervisor': ['dashboard.view', 'projects.view', 'tasks.view', 'workers.view', 'assignments.view', 'attendance.view', 'leave.view', 'stock.view', 'progress.view', 'warnings.view', 'risks.view', 'reports.view'],
  'Organization Administrator': ['dashboard.view', 'reports.view', 'users.manage', 'audit.view', 'settings.manage'],
}

export type DemoRole = keyof typeof DEMO_ROLES
