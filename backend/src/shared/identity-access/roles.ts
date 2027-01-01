import type { Permission } from "./permissions";

// Default set from RDD Table 3.7.
type RoleDef = { name: string; scope: "PLATFORM" | "ORGANIZATION"; permissions: Permission[] };

// These reach any project of their company. PM and SS need project membership.
export const COMPANY_WIDE_ROLES = ["OA", "CM", "WC", "PO", "FO"];

export const ROLES: Record<string, RoleDef> = {
  PA: {
    name: "Platform Administrator", scope: "PLATFORM",
    permissions: ["platform.organizations.verify", "platform.settings.manage", "roles.manage", "audit.view"],
  },
  OA: {
    name: "Organization Administrator", scope: "ORGANIZATION",
    permissions: [
      "organization.profile.manage", "users.manage", "roles.manage", "projects.members.manage", "audit.view", "settings.manage",
      "dashboard.view", "reports.view",
    ],
  },
  CM: {
    name: "Contractor Manager", scope: "ORGANIZATION",
    permissions: [
      "projects.members.manage",
      "projects.view", "expenses.view", "tasks.view", "assignments.view", "attendance.view",
      "procurement.view", "purchase.approve", "stock.view", "progress.view", "warnings.view",
      "changes.view", "changes.approve", "risks.view",
      "contingency.configure", "contingency.approve",
      "dashboard.view", "reports.view", "reports.export",
    ],
  },
  PM: {
    name: "Project Manager", scope: "ORGANIZATION",
    permissions: [
      "projects.view", "projects.manage", "projects.close", "budget.manage", "milestones.manage",
      "expenses.view", "tasks.view", "tasks.manage", "baseline.manage",
      "workers.view", "assignments.view", "assignments.manage", "attendance.view",
      "leave.view", "leave.request", "leave.decide",
      "procurement.view", "purchase.create", "purchase.approve",
      "stock.view", "stock.manage", "stock.receive",
      "progress.view", "progress.verify", "warnings.view", "warnings.manage",
      "changes.view", "changes.manage", "risks.view", "risks.manage", "actions.manage",
      "contingency.request", "dashboard.view", "reports.view", "reports.export",
    ],
  },
  SS: {
    name: "Site Supervisor", scope: "ORGANIZATION",
    permissions: [
      "projects.view", "tasks.view", "workers.view", "assignments.view",
      "attendance.view", "attendance.record", "leave.view", "leave.request",
      "stock.view", "stock.receive", "progress.view", "progress.record", "warnings.view",
      "risks.view", "risks.manage", "actions.manage", "dashboard.view", "reports.view",
    ],
  },
  WC: {
    name: "Workforce Coordinator", scope: "ORGANIZATION",
    permissions: [
      "projects.view", "workers.view", "workers.manage", "workers.verify", "skills.manage",
      "assignments.view", "attendance.view", "leave.view", "leave.request", "leave.decide",
      "warnings.view", "dashboard.view", "reports.view",
    ],
  },
  PO: {
    name: "Procurement Officer", scope: "ORGANIZATION",
    permissions: [
      "projects.view", "materials.manage", "suppliers.manage", "procurement.view", "purchase.create",
      "stock.view", "stock.manage", "stock.receive", "warnings.view", "dashboard.view", "reports.view",
    ],
  },
  FO: {
    name: "Finance Officer", scope: "ORGANIZATION",
    permissions: [
      "projects.view", "expenses.view", "expenses.manage", "payables.manage", "clientpayments.manage",
      "contingency.configure", "contingency.request", "warnings.view", "dashboard.view", "reports.view",
    ],
  },
};
