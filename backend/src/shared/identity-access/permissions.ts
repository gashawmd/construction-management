export const PERMISSIONS = [
  "platform.organizations.verify", "platform.settings.manage",
  "organization.profile.manage",
  "users.manage", "roles.manage", "projects.members.manage", "audit.view", "settings.manage",
  "workers.view", "workers.manage", "workers.verify", "skills.manage",
  "projects.view", "projects.manage", "budget.manage", "milestones.manage", "projects.close",
  "tasks.view", "tasks.manage", "baseline.manage",
  "assignments.view", "assignments.manage", "attendance.view", "attendance.record",
  "leave.view", "leave.request", "leave.decide",
  "materials.manage", "suppliers.manage", "procurement.view", "purchase.create",
  "purchase.approve", "stock.view", "stock.manage", "stock.receive",
  "expenses.view", "expenses.manage", "payables.manage", "clientpayments.manage",
  "contingency.configure", "contingency.request", "contingency.approve",
  "progress.view", "progress.record", "progress.verify", "warnings.view", "warnings.manage",
  "changes.view", "changes.manage", "changes.approve",
  "risks.view", "risks.manage", "actions.manage",
  "dashboard.view", "reports.view", "reports.export",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
