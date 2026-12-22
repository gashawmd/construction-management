// Statuses stored in the database come from Prisma, so each is declared once.
export { OrganizationStatus, AccountStatus, RoleScope, ProjectStatus } from "@prisma/client";

// These move into schema.prisma when the owning module adds its table.
const values = <const T extends readonly string[]>(...v: T) =>
  Object.fromEntries(v.map((x) => [x, x])) as { [K in T[number]]: K };

export const TaskStatus = values("NOT_STARTED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED");
export const PurchaseStatus = values(
  "DRAFT", "SUBMITTED", "APPROVED", "ORDERED", "PARTIALLY_DELIVERED", "DELIVERED", "REJECTED", "CANCELLED",
);
export const PaymentStatus = values("PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE");
export const WarningType = values("SCHEDULE", "SHORTAGE", "PROCUREMENT", "WORKFORCE", "BUDGET", "CRITICAL");
export const WarningStatus = values("OPEN", "ACKNOWLEDGED", "RESOLVED", "DISMISSED");
export const Severity = values("LOW", "MEDIUM", "HIGH");
export const ChangeStatus = values("DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "IMPLEMENTED");
export const VerificationStatus = values("PENDING", "VERIFIED", "REJECTED");
export const AttendanceStatus = values("PRESENT", "LATE", "ABSENT", "ON_LEAVE");
export const ContingencyMode = values("AMOUNT", "PERCENT");
export const ContingencyUsageStatus = values("REQUESTED", "APPROVED", "REJECTED");
