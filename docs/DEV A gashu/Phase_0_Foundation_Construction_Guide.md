---
title: "Shared Foundation (Phase 0): Implementation Summary and Developer Handover"
subtitle: "Construction Workforce and Project Management System · Developer A (Gashaw) · develop at d4b9b3c · 23 December 2026"
---

**Scope:** the shared base that all modules build on. No business module is built yet. Login is not built yet (Phase 1).

> **Evidence note.** Frontend tests, lint and build were run on `develop` at `d4b9b3c` while writing. Backend test results come from the author's machine (22 December) and green CI on the pull requests; they were not re-run for this document. Anything not checked is marked **Not verified**.

# 1. What this covers

1. Database foundation: organizations, users, roles, permissions, projects, members, audit log, settings, notifications.
2. Security pipeline: login token check, permissions, project guard, append-only audit.
3. API conventions: errors, validation, responses, pagination.
4. Business helpers: money, dual calendar, calculations.
5. Frontend base: design colors, API client, shared components, role-aware layout.
6. Tests and CI.

## Decisions that apply (please do not reopen without the team)

| Decision | Effect |
|---|---|
| Stack | Express 5, Prisma 6, PostgreSQL 16, Zod 4, React 19, Vite, Tailwind 4. Do not upgrade Prisma alone. |
| API base | `/api/v1`, backend port **5000**, frontend port **5173** |
| Login token | HTTP-only cookie `access_token`; a Bearer header also works |
| Passwords | Argon2id |
| Roles | 8 fixed roles; permissions from RDD Table 3.7; contingency rights from the blueprint |
| Another company's record | **404** |
| Project of own company, not assigned | **403** (the RDD says 404 in one place: confirm and update the RDD) |
| Organization-level roles | Reach any project of their company, only for their own functions |
| Money | Exact decimals, never floating point |
| Time | Stored as UTC; "today" and "overdue" use East Africa Time |
| Audit | Rows cannot be updated or deleted (database trigger) |

## Gaps against the Phase 0 document

| Missing | Note |
|---|---|
| Active project selector, notification bell, user menu, breadcrumb | Proposed for Phase 1; **team has to agree** |
| Icon, StateBlock, Money, DualDate, Percent, VarianceBadge, Spinner, Alert, Badge | Not built |
| `usePermission`, `useUnsavedChanges` | Not built |
| Component options | No button sizes or disabled reason, confirm risk levels, table sorting or row click, URL filters; WarningCard only acknowledges |
| React Hook Form and Zod on the frontend | Not installed |
| Screen handling of 401, 403, 422, 500 and token refresh | Errors arrive as `ApiError`; nothing redirects yet |
| Status lists | Risk, action and delay-cause lists missing; frontend does not share backend lists |
| Login rate limit | With Phase 1 |
| README, CONTRIBUTING, CODEOWNERS | Empty apart from a title; protection of `develop` **Not verified** |
| Component tests | Only some components |

# 2. Verification

| Check | Result |
|---|---|
| Backend tests (7 unit, 8 security) | 15 passed (author's machine) |
| Backend type-check | Clean (author's machine and CI) |
| Seed run twice | 8 roles, 55 permissions, 15 users, 4 project members; no duplicates |
| Frontend tests | 6 passed |
| Frontend lint and build | Clean |
| CI | Green on pull requests #3, #4, #5 |

**Seen in the browser:** layout and role menu (Project Manager, Site Supervisor, Organization Administrator), buttons, chips, form field, table, drawer, toast, filters, warning card.

**Not verified:** a real frontend-to-backend request; the confirm dialog; `usePaginatedQuery` against a real endpoint; file storage, notifications and scheduler in use; phone and tablet layout; a fresh-clone setup by a second developer.

# 3. What exists

## 3.1 Pull requests

| # | Content |
|---|---|
| 1 | Project setup |
| 2 | Environment validation |
| 3 | Backend foundation and CI |
| 4 | Frontend foundation |
| 5 | More components and frontend tests |

## 3.2 Database (`backend/prisma/schema.prisma`)

| Table | Holds | Notes |
|---|---|---|
| `Organization` | Contractor companies | Capital O (from the first migration). Status: PENDING, VERIFIED, REJECTED, INFORMATION_REQUESTED, SUSPENDED |
| `users` | Accounts | Email unique across all companies; `organizationId` is null for the Platform Administrator; status ACTIVE, INACTIVE, LOCKED |
| `roles`, `permissions` | Role and action lists | |
| `user_roles`, `role_permissions` | Links | |
| `projects` | Minimal project | Code unique per company. **Mikyas extends it** |
| `project_members` | Who is on a project | |
| `audit_logs` | History | Append-only |
| `settings` | Per-company key and value | |
| `notifications` | Per-user messages | `readAt` null means unread |

Migrations: `20261220211544_init`, `20261222094242_foundation`.

## 3.3 Backend files (`backend/src`)

| Path | What it does |
|---|---|
| `app.ts` | `createApp(routes)`: public health route, then authentication for everything under `/api/v1` |
| `routes.ts` | **Add your module here** |
| `server.ts` | Starts the API and the scheduler |
| `config/env.ts` | Validated settings (`env`) |
| `middleware/` | `requestId`, `authenticate`, `loadUserContext`, `requirePermission`, `projectGuard`, `validate` and `input`, `errorHandler`, `types` |
| `shared/errors/AppError.ts` | `AppError`, `Errors` |
| `shared/utils/` | `ok`, `created`, `pageQuery`, `toSkipTake`, `pageMeta`, `logger` |
| `shared/database/prisma.ts` | `prisma`, `Db` |
| `shared/audit/auditRecorder.ts` | `recordAudit(db, entry)` |
| `shared/identity-access/` | `PERMISSIONS`, `ROLES` |
| `shared/money/` | `money`, `round2`, `sum`, `percentOf`, `formatETB` |
| `shared/dates/` | `todayInEAT`, `isOverdue`, `toEthiopian`, `formatDual` |
| `shared/calculations/` | Progress, variance, stock, shortage, price alert, budget, overtime, risk, cost variance, contingency |
| `shared/enums/` | Status lists |
| `shared/notifications/` | `notify(db, data)` |
| `shared/documents/fileService.ts` | `saveFile`, `readStoredFile` (PDF, PNG, JPEG up to 5 MB) |
| `shared/scheduler/` | Daily 06:00 job, empty until Phase 5 |

Also: `backend/prisma/seed.ts`, `backend/tests/` (setup, fixtures, unit, integration), `.github/workflows/ci.yml`, `docker-compose.yml`.

# 4. Rules every module follows

1. **Order on a protected route:** `requirePermission` → `projectGuard` → `validate` → handler. Login check and user loading already run.
2. **Always filter by `req.ctx.organizationId`.** Never accept a company id from the request.
3. **`projectGuard` only protects routes with `:projectId`.** Lists must filter by membership themselves (example below).
4. **A record reached by its own id** (a task, a worker) must be looked up together with the organization id, and checked against its project.
5. **When adding a project member,** check the user belongs to the same company; the database does not enforce this.
6. **Audit every important change** inside the same transaction.
7. **Money:** database `Decimal(14,2)`, use the `money` helpers. The API sends decimals as strings.
8. **Errors:** throw `Errors.*`; never build error replies yourself.
9. **Permissions:** add the key in `permissions.ts`, assign it in `roles.ts`, run the seed. **The seed replaces the permissions of the 8 roles**, so manual database edits are lost.
10. **Never edit an applied migration.** Make a new one, and tell the team before changing the schema.
11. **Calculations** stay pure, in `shared/calculations`, with a test for each.

# 5. API conventions

## 5.1 Replies

```json
{ "data": {} }
{ "data": [], "meta": { "page": 1, "pageSize": 25, "total": 0, "totalPages": 0 } }
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are not valid",
             "fields": { "name": "..." }, "reference": "<request id>" } }
```

| Status | Code | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Body is not valid JSON |
| 401 | `UNAUTHENTICATED` | No or bad token, or user not ACTIVE |
| 403 | `FORBIDDEN` | Permission missing, project not assigned, company suspended |
| 404 | `NOT_FOUND` | Missing record or another company's record |
| 409 | `CONFLICT` | Duplicate value |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 1 MB |
| 422 | `VALIDATION_ERROR` | Field rules |
| 500 | `INTERNAL_ERROR` | Unexpected; search the log for the reference |

Routes today: `GET /api/health` and `GET /api/v1/health` only.

## 5.2 How to add a module endpoint

File `backend/src/modules/projects/routes.ts`:

```ts
import { Router } from "express";
import { z } from "zod";
import { projectGuard } from "../../middleware/projectGuard";
import { requirePermission } from "../../middleware/requirePermission";
import { input, validate } from "../../middleware/validate";
import { recordAudit } from "../../shared/audit/auditRecorder";
import { prisma } from "../../shared/database/prisma";
import { Errors } from "../../shared/errors/AppError";
import { pageMeta, pageQuery, toSkipTake } from "../../shared/utils/pagination";
import { ok } from "../../shared/utils/respond";

export const projectRoutes = Router();

// List: there is no :projectId, so YOU must filter by organization and membership.
projectRoutes.get("/", requirePermission("projects.view"), validate({ query: pageQuery }), async (req, res) => {
  const { organizationId, userId, orgPermissions } = req.ctx!;
  if (!organizationId) throw Errors.notFound("Project");
  const { query } = input<{ query: z.infer<typeof pageQuery> }>(res);
  const where = {
    organizationId,
    ...(orgPermissions.has("projects.view") ? {} : { members: { some: { userId } } }),
  };
  const [rows, total] = await Promise.all([
    prisma.project.findMany({ where, ...toSkipTake(query), orderBy: { createdAt: "desc" } }),
    prisma.project.count({ where }),
  ]);
  ok(res, rows, pageMeta(total, query));
});

const rename = z.object({ name: z.string().trim().min(1) });

// Change: permission, then project guard, then validation. Audit in the same transaction.
projectRoutes.patch(
  "/:projectId",
  requirePermission("projects.manage"),
  projectGuard,
  validate({ body: rename }),
  async (req, res) => {
    const { body } = input<{ body: z.infer<typeof rename> }>(res);
    const id = String(req.params.projectId);
    const updated = await prisma.$transaction(async (tx) => {
      const before = await tx.project.findUniqueOrThrow({ where: { id } });
      const after = await tx.project.update({ where: { id }, data: { name: body.name } });
      await recordAudit(tx, {
        organizationId: after.organizationId,
        userId: req.ctx!.userId,
        action: "project.rename",
        entityType: "Project",
        entityId: id,
        before: { name: before.name },
        after: { name: after.name },
        requestId: req.requestId,
      });
      return after;
    });
    ok(res, updated);
  },
);
```

Register it in `backend/src/routes.ts`:

```ts
import { projectRoutes } from "./modules/projects/routes";
routes.use("/projects", projectRoutes);
```

*This example was not run; check it with `npm run typecheck` and tests when you use it.* `pageQuery` accepts a `sort` text: allow only fields you list before using it. After `validate`, read values with `input(res)`, not `req.query`.

## 5.3 Trying a protected route before login exists

```bash
cd backend
ID=$(docker exec cwpms-db psql -U cwpms -d cwpms -tAc "select id from users where email='pm.a@demo.test'")
TOKEN=$(ID=$ID node -e 'require("dotenv").config({quiet:true});
console.log(require("jsonwebtoken").sign({sub:process.env.ID}, process.env.JWT_ACCESS_SECRET,{expiresIn:"1h"}))')
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:5000/api/v1/projects
```

For screens, you can set that token in the browser console on localhost: `document.cookie = "access_token=<token>; path=/"` (**Not verified**). Never do this outside development.

# 6. Frontend

## 6.1 Files (`frontend/src`)

| Path | What it does |
|---|---|
| `index.css` | Colors, fonts, text classes. Use these, not your own colors |
| `services/apiClient.ts` | `api.get/post/put/patch/delete/list`, `ApiError` |
| `services/queryClient.ts` | Loading defaults |
| `hooks/usePaginatedQuery.ts` | Paged lists |
| `utils/dualCalendar.ts`, `eat.ts` | Copy of the backend date code: **keep both the same** |
| `layouts/navConfig.ts` | Menu links |
| `layouts/AppLayout.tsx`, `Sidebar.tsx` | Page frame |
| `App.tsx` | Routes; every menu item is a placeholder page |
| `app/demoUser.ts` | **Temporary** roles for "Preview as" (remove in Phase 1) |
| `app/PreviewPage.tsx` | `/preview` |
| `components/ui/` | Shared components |

## 6.2 Components

| Component | Main properties |
|---|---|
| `Button` | `variant` (primary, secondary, danger), `loading`, normal button properties |
| `StatusChip` | `domain` (project, task, purchase, payment, severity, approval, verification, attendance), `value` |
| `EmptyState` | `title`, `message`, `action` |
| `Modal` / `ConfirmModal` | `open`, `title`, `onClose` / `message`, `confirmLabel`, `danger`, `loading`, `onConfirm`, `onCancel` |
| `Drawer` | `open`, `title`, `onClose` |
| `FormField` | `label`, `error`, normal input properties |
| `DataTable` | `columns`, `rows`, `rowKey`, `loading`, `error`, `emptyTitle`, `page`, `totalPages`, `onPageChange` |
| `KpiCard` | `label`, `value`, `hint`, `loading` |
| `NoticeBanner` | `tone` (info, success, warning, error) |
| `useToast` | `toast(message, 'success' \| 'error' \| 'info')` |
| `PageHeader` | `title`, `subtitle`, `action` |
| `FilterBar` | `search`, `onSearch`, `placeholder`, extra filters as children |
| `SegmentedOptions` | `label`, `options`, `value`, `onChange` |
| `WarningCard` | `severity`, `title`, `message`, `onAcknowledge` |

## 6.3 How to build a page

File `frontend/src/modules/projects/ProjectsPage.tsx` (type-checked):

```tsx
import { useState } from 'react'
import { DataTable } from '../../components/ui/DataTable'
import { FilterBar } from '../../components/ui/FilterBar'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusChip } from '../../components/ui/StatusChip'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'

type Project = { id: string; code: string; name: string; status: string }

export function ProjectsPage() {
  const [search, setSearch] = useState('')
  const list = usePaginatedQuery<Project>('projects', '/projects', { search })

  return (
    <div className="space-y-4">
      <PageHeader title="Projects" />
      <FilterBar search={search} onSearch={setSearch} />
      <DataTable
        rows={list.data?.data ?? []}
        rowKey={(p) => p.id}
        loading={list.isPending}
        error={list.error?.message}
        page={list.page}
        totalPages={list.data?.meta.totalPages}
        onPageChange={list.setPage}
        columns={[
          { key: 'code', header: 'Code', render: (p) => p.code },
          { key: 'name', header: 'Name', render: (p) => p.name },
          { key: 'status', header: 'Status', render: (p) => <StatusChip domain="project" value={p.status} /> },
        ]}
      />
    </div>
  )
}
```

Then in `App.tsx`, use your page instead of the placeholder for its path. The search text is sent to the server, but **the example endpoint above ignores it**: add `search` to its query schema and filter.

# 7. Setup and testing

```bash
git switch develop && git pull
docker compose up -d
cd backend
npm install
[ -f .env ] || cp .env.example .env
# set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET (openssl rand -hex 32)
# set SEED_PASSWORD (8+ characters)
npx prisma migrate dev
npm run prisma:seed
docker exec cwpms-db createdb -U cwpms cwpms_test
DATABASE_URL="postgresql://cwpms:cwpms_dev_password@localhost:5433/cwpms_test?schema=public" \
  npx prisma migrate deploy
npm run dev          # http://localhost:5000

cd ../frontend       # second terminal
npm install
cp .env.example .env
npm run dev          # http://localhost:5173  and /preview
```

**Checks before every pull request**

```bash
cd backend && npm run typecheck && npm test && npm run build
cd ../frontend && npm run lint && npm test && npm run build
```

After a new migration, run the `migrate deploy` line for the test database again.

**Demo accounts** (password is your `SEED_PASSWORD`): `platform.admin@demo.test`, and `oa`, `cm`, `pm`, `ss`, `wc`, `po`, `fo` followed by `.a@demo.test` or `.b@demo.test` for the two companies. Only `pm` and `ss` are members of the demo project `PRJ-001`.

**Writing tests** (see `tests/integration/security.test.ts`): for each endpoint test 401, 403 (no permission), 404 (other company), 403 (unassigned project), 422 and success. Two traps:

- In the fixtures, permissions belong to the **role code**, so all test users with code `PM` share them.
- `resetDatabase()` clears a fixed list of tables and, through `CASCADE`, tables that reference them. **Add any new table that does not.**

# 8. Phase 0 requirement status

| Requirement | Result |
|---|---|
| Apps start, migrations and seed work | Met (author's machine) |
| Fresh-clone setup by a second developer | **Not verified** |
| Every protected route passes the security pipeline | Met for the pipeline; no module routes yet |
| Calculation worked examples pass | Met |
| Security tests (401, 403, 404, 403 project, 422) | Met |
| Audit cannot be changed | Met (delete tested) |
| Shared components with states and tests | Partly met |
| Layout and navigation by role | Partly met (demo roles) |
| CI on pull requests | Met |
| Team documentation and repository rules | Partly met (this handover) |

# 9. Next work

| Developer | Area | Phases | First steps |
|---|---|---|---|
| Gashaw (A) | Security and monitoring | 1, then 5 | Login, organizations, users, members, real user in the frontend |
| Yared (B) | Workforce | 2, then 4 | Worker tables, skills, documents (`saveFile`), verification |
| Mikyas (C) | Projects and resources | 3, then 6 | Extend `projects`, tasks, milestones, budget |

This split comes from section 18 of the Phase 0 document; confirm it together.

**Yared and Mikyas can start now** with tables, services, endpoints and tests, using section 5.3 to call them. Real login and member management come with Phase 1.

## Phase 1 must also handle

- Only SUSPENDED companies are blocked today. Users of PENDING or REJECTED companies are **not** blocked.
- There is a `failedLogins` counter but no lock-until time and no refresh-token storage.
- Cookie settings (`httpOnly`, `secure`, `sameSite`) and login rate limit.
- `GET /me` with permissions, then remove `demoUser.ts`.

# 10. Team rules

- Branch `feature/<module>-<what>`, pull request into `develop`, merge only when CI is green.
- Do not commit `.env`, `storage/` or `dist/`.
- Changes to `backend/src/shared`, `backend/src/middleware`, `schema.prisma` and `components/ui` need review.
- Do not run `npm audit fix --force`. The backend reported 4 high warnings that are **not yet reviewed**.

# 11. Open questions

| # | Question |
|---|---|
| 1 | Move project selector and notification bell to Phase 1? |
| 2 | Confirm warning permissions and organization settings rights (not in Table 3.7). |
| 3 | 403 or 404 for an unassigned project? Make the RDD and code agree. |
| 4 | Should the Contractor Manager get a read-only users view (`users.view`)? |
| 5 | Who reviews the 4 dependency warnings? |

# Appendix: role permissions

Roles: PA Platform Admin, OA Organization Admin, CM Contractor Manager, PM Project Manager, SS Site Supervisor, WC Workforce Coordinator, PO Procurement Officer, FO Finance Officer. Generated from `roles.ts`.

| Permission | PA | OA | CM | PM | SS | WC | PO | FO |
|--------------|--|--|--|--|--|--|--|--|
| platform.organizations.verify | ✓ |  |  |  |  |  |  |  |
| platform.settings.manage | ✓ |  |  |  |  |  |  |  |
| users.manage |  | ✓ |  |  |  |  |  |  |
| roles.manage |  | ✓ |  |  |  |  |  |  |
| projects.members.manage |  | ✓ |  |  |  |  |  |  |
| audit.view | ✓ | ✓ |  |  |  |  |  |  |
| settings.manage |  | ✓ |  |  |  |  |  |  |
| workers.view |  |  |  | ✓ | ✓ | ✓ |  |  |
| workers.manage |  |  |  |  |  | ✓ |  |  |
| workers.verify |  |  |  |  |  | ✓ |  |  |
| skills.manage |  |  |  |  |  | ✓ |  |  |
| projects.view |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| projects.manage |  |  |  | ✓ |  |  |  |  |
| budget.manage |  |  |  | ✓ |  |  |  |  |
| milestones.manage |  |  |  | ✓ |  |  |  |  |
| projects.close |  |  |  | ✓ |  |  |  |  |
| tasks.view |  |  | ✓ | ✓ | ✓ |  |  |  |
| tasks.manage |  |  |  | ✓ |  |  |  |  |
| baseline.manage |  |  |  | ✓ |  |  |  |  |
| assignments.view |  |  | ✓ | ✓ | ✓ | ✓ |  |  |
| assignments.manage |  |  |  | ✓ |  |  |  |  |
| attendance.view |  |  | ✓ | ✓ | ✓ | ✓ |  |  |
| attendance.record |  |  |  |  | ✓ |  |  |  |
| leave.view |  |  |  | ✓ | ✓ | ✓ |  |  |
| leave.request |  |  |  | ✓ | ✓ | ✓ |  |  |
| leave.decide |  |  |  | ✓ |  | ✓ |  |  |
| materials.manage |  |  |  |  |  |  | ✓ |  |
| suppliers.manage |  |  |  |  |  |  | ✓ |  |
| procurement.view |  |  | ✓ | ✓ |  |  | ✓ |  |
| purchase.create |  |  |  | ✓ |  |  | ✓ |  |
| purchase.approve |  |  | ✓ | ✓ |  |  |  |  |
| stock.view |  |  | ✓ | ✓ | ✓ |  | ✓ |  |
| stock.manage |  |  |  | ✓ |  |  | ✓ |  |
| stock.receive |  |  |  | ✓ | ✓ |  | ✓ |  |
| expenses.view |  |  | ✓ | ✓ |  |  |  | ✓ |
| expenses.manage |  |  |  |  |  |  |  | ✓ |
| payables.manage |  |  |  |  |  |  |  | ✓ |
| clientpayments.manage |  |  |  |  |  |  |  | ✓ |
| contingency.configure |  |  | ✓ |  |  |  |  | ✓ |
| contingency.request |  |  |  | ✓ |  |  |  | ✓ |
| contingency.approve |  |  | ✓ |  |  |  |  |  |
| progress.view |  |  | ✓ | ✓ | ✓ |  |  |  |
| progress.record |  |  |  |  | ✓ |  |  |  |
| progress.verify |  |  |  | ✓ |  |  |  |  |
| warnings.view |  |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| warnings.manage |  |  |  | ✓ |  |  |  |  |
| changes.view |  |  | ✓ | ✓ |  |  |  |  |
| changes.manage |  |  |  | ✓ |  |  |  |  |
| changes.approve |  |  | ✓ |  |  |  |  |  |
| risks.view |  |  | ✓ | ✓ | ✓ |  |  |  |
| risks.manage |  |  |  | ✓ | ✓ |  |  |  |
| actions.manage |  |  |  | ✓ | ✓ |  |  |  |
| dashboard.view |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| reports.view |  | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| reports.export |  |  | ✓ | ✓ |  |  |  |  |

# Appendix: reference documents

This handover does not replace these. Ask Gashaw for them; they are not all in the repository.

- `Construction_Workforce_Project_Management_RAD_RDD_Revised.docx`: requirements and design, including permission Table 3.7.
- `Construction_Management_System_Final_Technical_Blueprint`: phases, modules and contingency rules.
- `phase_0_shared_foundation_construction.md`: what Phase 0 asked for.

The code in the repository is the source of truth where this document differs from it.

# Appendix: every file in the repository

Read from `develop` at d4b9b3c. The full code is in the repository; "Exports" are the names you can import.

## Root and repository

**`.editorconfig`**\
Editor settings. **Empty.**

**`.github/CODEOWNERS`**\
Required reviewers. **Empty.**

**`.github/ISSUE_TEMPLATE/bug_report.md`**\
Bug report template. **Empty.**

**`.github/ISSUE_TEMPLATE/feature_request.md`**\
Feature request template. **Empty.**

**`.github/PULL_REQUEST_TEMPLATE.md`**\
Pull request template. **Empty.**

**`.github/workflows/ci.yml`**\
CI on pull requests to develop and main. Backend: PostgreSQL service, generate, migrate, type-check, test, build. Frontend: lint, test, build.

**`.gitignore`**\
Keeps node_modules, build output, .env files, logs and storage/ out of Git.

**`CONTRIBUTING.md`**\
Contribution rules. **Empty.**

**`LICENSE`**\
License text. **Empty.**

**`README.md`**\
Project title only.

**`docker-compose.yml`**\
PostgreSQL 16 container `cwpms-db`, port 5433, volume `pgdata`.

## Backend: setup and database

**`backend/.env.example`**\
Backend settings to copy to `.env`: NODE_ENV, PORT, DATABASE_URL, JWT secrets, token lifetimes, CORS_ORIGIN, FILE_STORAGE_PATH, SEED_PASSWORD.

**`backend/package-lock.json`**\
Exact dependency versions (generated).

**`backend/package.json`**\
Dependencies and scripts: dev, build, start, test, typecheck, prisma:migrate, prisma:seed.

**`backend/prisma/migrations/20261220211544_init/migration.sql`**\
First table: Organization.

**`backend/prisma/migrations/20261222094242_foundation/migration.sql`**\
Foundation tables and the trigger that blocks audit update and delete.

**`backend/prisma/migrations/migration_lock.toml`**\
Records the database type (generated).

**`backend/prisma/schema.prisma`**\
All database models and enums (section 3.2).

**`backend/prisma/seed.ts`**\
Creates permissions, 8 roles, 2 demo companies, users, a project each and settings. Safe to repeat; refuses production.

**`backend/tsconfig.json`**\
TypeScript settings; compiles `src/` to `dist/`.

**`backend/vitest.config.mts`**\
Test settings: Node, one file at a time, loads tests/setup.ts.

## Backend: source

**`backend/src/app.ts`**\
Builds the Express app: request id, security headers, CORS, JSON, cookies, health, protected `/api/v1`, errors.

```ts
function createApp(protectedRoutes: Router = Router())
```

**`backend/src/config/env.ts`**\
Validates environment settings at startup.

```ts
const env = parsed.data;
```

**`backend/src/middleware/authenticate.ts`**\
Reads and verifies the token; sets `req.userId`.

```ts
const ACCESS_COOKIE = "access_token";
const authenticate: RequestHandler = (req, _res, next)
```

**`backend/src/middleware/errorHandler.ts`**\
Turns any error into the standard reply; 404 for unknown routes.

```ts
const notFoundHandler: RequestHandler = ()
const errorHandler: ErrorRequestHandler = (err, req, res, next)
```

**`backend/src/middleware/loadUserContext.ts`**\
Loads the user, company, roles and permissions into `req.ctx`; blocks inactive users and suspended companies.

```ts
const loadUserContext: RequestHandler = async (req, _res, next)
```

**`backend/src/middleware/projectGuard.ts`**\
404 for another company; 403 for an unassigned project.

```ts
const projectGuard: RequestHandler = async (req, res, next)
```

**`backend/src/middleware/requestId.ts`**\
Gives each request an id (`X-Request-Id`).

```ts
const requestId: RequestHandler = (req, res, next)
```

**`backend/src/middleware/requirePermission.ts`**\
403 unless the user has the permission.

```ts
const requirePermission = (key: Permission): RequestHandler
```

**`backend/src/middleware/types.ts`**\
Types for `req.ctx`, `req.userId`, `req.requestId`.

```ts
type RequestContext =
```

**`backend/src/middleware/validate.ts`**\
Checks params, query and body with Zod; 422 with field messages.

```ts
const validate = (schemas: Schemas): RequestHandler
const input = <T>(res: Response) => res.locals.input as T;
```

**`backend/src/routes.ts`**\
Central router. Each module registers here.

```ts
const routes = Router();
```

**`backend/src/server.ts`**\
Loads .env, validates it, starts the API and the scheduler.

**`backend/src/shared/audit/auditRecorder.ts`**\
Writes one audit row.

```ts
type AuditEntry =
const recordAudit = (db: Db, entry: AuditEntry) => db.auditLog.create({ data: entry });
```

**`backend/src/shared/calculations/index.ts`**\
Pure business formulas.

```ts
function projectProgress(tasks: { duration: number; progress: number }[]): number
function plannedProgress(start: Date, end: Date, today: Date): number
const scheduleVariance = (actual: number, planned: number) => actual - planned;
const availableStock = (onHand: number, reserved: number) => onHand - reserved;
const shortage = (required: number, available: number, incoming: number)
const priceAlert = (newPrice: MoneyInput, reference: MoneyInput, pct = 10)
const remainingBudget = (planned: MoneyInput, expenses: MoneyInput[])
function overtime(inTime: string, outTime: string, breakHours: number, normalHours = 8)
const riskScore = (probability: number, impact: number) => probability * impact;
function costVariance(actual: MoneyInput, estimated: MoneyInput): number
function contingency(planned: MoneyInput, mode: "AMOUNT" | "PERCENT", value: MoneyInput)
const contingencyRemaining = (reserve: MoneyInput, approvedUsages: MoneyInput[])
```

**`backend/src/shared/database/prisma.ts`**\
The one database client.

```ts
const prisma = new PrismaClient();
type Db = PrismaClient | Prisma.TransactionClient;
```

**`backend/src/shared/dates/dualCalendar.ts`**\
Gregorian to Ethiopian conversion and display.

```ts
const ETH_MONTHS = [
function toEthiopian(date: Date)
function formatDual(date: Date): string
```

**`backend/src/shared/dates/eat.ts`**\
East Africa Time: today, overdue.

```ts
function startOfDayEAT(date: Date): Date
const todayInEAT = (now = new Date()) => startOfDayEAT(now);
const isOverdue = (dueDate: Date, now = new Date())
function eatParts(date: Date)
```

**`backend/src/shared/documents/fileService.ts`**\
Private file storage with type and size checks.

```ts
const MAX_FILE_BYTES = 5 * 1024 * 1024;
async function saveFile(organizationId: string, buffer: Buffer, mime: string)
function readStoredFile(key: string)
```

**`backend/src/shared/enums/index.ts`**\
Allowed status values.

```ts
{ OrganizationStatus, AccountStatus, RoleScope, ProjectStatus } from "@prisma/client";
const TaskStatus = values("NOT_STARTED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED");
const PurchaseStatus = values( "DRAFT", "SUBMITTED", "APPROVED", "ORDERED", "PARTIALLY_DELIVERED", "DELIVERED", "REJECTED", "CANCELLED", );
const PaymentStatus = values("PENDING", "PARTIALLY_PAID", "PAID", "OVERDUE");
const WarningType = values("SCHEDULE", "SHORTAGE", "PROCUREMENT", "WORKFORCE", "BUDGET", "CRITICAL");
const WarningStatus = values("OPEN", "ACKNOWLEDGED", "RESOLVED", "DISMISSED");
const Severity = values("LOW", "MEDIUM", "HIGH");
const ChangeStatus = values("DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "IMPLEMENTED");
const VerificationStatus = values("PENDING", "VERIFIED", "REJECTED");
const AttendanceStatus = values("PRESENT", "LATE", "ABSENT", "ON_LEAVE");
const ContingencyMode = values("AMOUNT", "PERCENT");
const ContingencyUsageStatus = values("REQUESTED", "APPROVED", "REJECTED");
```

**`backend/src/shared/errors/AppError.ts`**\
Standard errors.

```ts
class AppError extends Error
const Errors =
```

**`backend/src/shared/identity-access/permissions.ts`**\
List of all 55 permission keys.

```ts
const PERMISSIONS = [
type Permission = (typeof PERMISSIONS)[number];
```

**`backend/src/shared/identity-access/roles.ts`**\
The 8 roles and their permissions.

```ts
const ROLES: Record<string, RoleDef> =
```

**`backend/src/shared/money/index.ts`**\
Exact money arithmetic and ETB format.

```ts
const Decimal = Prisma.Decimal;
type MoneyInput = Prisma.Decimal | string | number;
const money = (value: MoneyInput) => new Decimal(value);
const round2 = (value: MoneyInput)
const sum = (values: MoneyInput[])
const percentOf = (amount: MoneyInput, percent: MoneyInput)
function formatETB(value: MoneyInput): string
```

**`backend/src/shared/notifications/notificationService.ts`**\
Creates a notification for a user.

```ts
type NewNotification =
const notify = (db: Db, data: NewNotification) => db.notification.create({ data });
```

**`backend/src/shared/scheduler/index.ts`**\
Daily 06:00 job; does nothing yet.

```ts
function startScheduler()
```

**`backend/src/shared/utils/logger.ts`**\
One JSON line per event; silent in tests.

```ts
const logger =
```

**`backend/src/shared/utils/pagination.ts`**\
Page query rules and page information.

```ts
const pageQuery = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), sort: z.string().op…
const toSkipTake = ({ page, pageSize }: Page) => ({ skip: (page - 1) * pageSize, take: pageSize, });
const pageMeta = (total: number, { page, pageSize }: Page) => ({ page, pageSize, total, totalPages: Math.ceil(total / pageSize), });
```

**`backend/src/shared/utils/respond.ts`**\
Success replies.

```ts
function ok<T>(res: Response, data: T, meta?: unknown)
function created<T>(res: Response, data: T)
```

## Backend: tests

**`backend/tests/fixtures/index.ts`**\
Test helpers: reset database, make company, user and token.

**`backend/tests/integration/security.test.ts`**\
8 tests: security pipeline and append-only audit.

**`backend/tests/setup.ts`**\
Points tests at the `cwpms_test` database.

**`backend/tests/unit/shared.test.ts`**\
7 tests: calculations, money, dates.

## Frontend: setup

**`frontend/.env.example`**\
`VITE_API_URL=http://localhost:5000` (no `/api`).

**`frontend/.gitignore`**\
Frontend ignore rules.

**`frontend/eslint.config.js`**\
Lint rules.

**`frontend/index.html`**\
Page shell, title, fonts.

**`frontend/package-lock.json`**\
Exact dependency versions (generated).

**`frontend/package.json`**\
Dependencies and scripts: dev, build, lint, test, preview.

**`frontend/public/favicon.svg`**\
Browser tab icon (starter file).

**`frontend/public/icons.svg`**\
Starter icon sprite; not used by our components.

**`frontend/tsconfig.app.json`**\
TypeScript settings for `src/`.

**`frontend/tsconfig.json`**\
TypeScript project references.

**`frontend/tsconfig.node.json`**\
TypeScript settings for the Vite config.

**`frontend/vite.config.ts`**\
Vite with React and Tailwind.

**`frontend/vitest.config.ts`**\
Tests run in a simulated browser (jsdom).

## Frontend: components

**`frontend/src/components/ui/Button.tsx`**\
Button with variants and loading.

```ts
function Button({ variant = 'primary', loading = false, disabled, className = '', children, ...rest }: Props)
```

**`frontend/src/components/ui/DataTable.tsx`**\
Table with loading, empty, error and pages.

```ts
type Column<T> = { key: string; header: string; render: (row: T) => ReactNode }
function DataTable<T>({ columns, rows, rowKey, loading, error, emptyTitle = 'Nothing here yet', page = 1, totalPages = 1, onPageChange }: Props<T>)
```

**`frontend/src/components/ui/Drawer.tsx`**\
Side panel.

```ts
function Drawer({ open, title, onClose, children }: Props)
```

**`frontend/src/components/ui/EmptyState.tsx`**\
"Nothing here" box.

```ts
function EmptyState({ title, message, action }: Props)
```

**`frontend/src/components/ui/FilterBar.tsx`**\
Search box and filters.

```ts
function FilterBar({ search, onSearch, placeholder = 'Search…', children }: Props)
```

**`frontend/src/components/ui/FormField.tsx`**\
Labelled input with error.

```ts
function FormField({ label, error, className = '', ...rest }: Props)
```

**`frontend/src/components/ui/KpiCard.tsx`**\
Dashboard number.

```ts
function KpiCard({ label, value, hint, loading }: Props)
```

**`frontend/src/components/ui/Modal.tsx`**\
Dialog and confirmation.

```ts
function Modal({ open, title, onClose, children }: ModalProps)
function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger, loading, onConfirm, onCancel }: ConfirmProps)
```

**`frontend/src/components/ui/NoticeBanner.tsx`**\
Page message.

```ts
function NoticeBanner({ tone = 'info', children }: Props)
```

**`frontend/src/components/ui/PageHeader.tsx`**\
Title and main action.

```ts
function PageHeader({ title, subtitle, action }: Props)
```

**`frontend/src/components/ui/SegmentedOptions.tsx`**\
Switch between choices.

```ts
function SegmentedOptions<T extends string>({ label, options, value, onChange }: Props<T>)
```

**`frontend/src/components/ui/StatusChip.tsx`**\
Colored status label.

```ts
function StatusChip({ domain, value }: Props)
```

**`frontend/src/components/ui/ToastProvider.tsx`**\
Shows short messages.

```ts
function ToastProvider({ children }: { children: ReactNode })
```

**`frontend/src/components/ui/WarningCard.tsx`**\
Warning with acknowledge button.

```ts
function WarningCard({ severity, title, message, onAcknowledge }: Props)
```

**`frontend/src/components/ui/toastContext.ts`**\
`useToast` hook.

```ts
type ToastTone = 'success' | 'error' | 'info'
const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {})
const useToast = () => useContext(ToastContext)
```

## Frontend: other source

**`frontend/src/App.tsx`**\
Routes: a placeholder per menu item, `/preview`, not-found.

```ts
default App
```

**`frontend/src/app/PreviewExtras.tsx`**\
Second part of the preview.

```ts
function PreviewExtras()
```

**`frontend/src/app/PreviewPage.tsx`**\
Component preview page.

```ts
function PreviewPage()
```

**`frontend/src/app/demoUser.ts`**\
**Temporary** permissions for "Preview as".

```ts
const DEMO_ROLES =
type DemoRole = keyof typeof DEMO_ROLES
```

**`frontend/src/assets/hero.png`**\
Starter image, unused.

**`frontend/src/assets/react.svg`**\
Starter image, unused.

**`frontend/src/assets/vite.svg`**\
Starter image, unused.

**`frontend/src/hooks/usePaginatedQuery.ts`**\
Loads a paged list.

```ts
function usePaginatedQuery<T>(key: string, path: string, filters: Record<string, unknown> = {})
```

**`frontend/src/index.css`**\
Color tokens, fonts, text classes, animations.

**`frontend/src/layouts/AppLayout.tsx`**\
Header, sidebar and page area.

```ts
function AppLayout()
```

**`frontend/src/layouts/Sidebar.tsx`**\
Menu filtered by permission.

```ts
function Sidebar({ permissions, open, onNavigate }: Props)
```

**`frontend/src/layouts/navConfig.ts`**\
The list of menu links.

```ts
const NAV: { group?: string; items: NavItem[] }[] = [
```

**`frontend/src/main.tsx`**\
Entry point: data loading and toast providers.

**`frontend/src/services/apiClient.ts`**\
Calls the backend; turns failures into `ApiError`.

```ts
class ApiError extends Error
type PageMeta = { page: number; pageSize: number; total: number; totalPages: number }
const api =
```

**`frontend/src/services/queryClient.ts`**\
Caching and retry defaults.

```ts
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, // Retry once, but not when the server rejected the request (4xx). retry: …
```

**`frontend/src/tests/components.test.tsx`**\
5 component tests.

**`frontend/src/tests/dualCalendar.test.ts`**\
1 calendar test.

**`frontend/src/utils/dualCalendar.ts`**\
Copy of the backend calendar code.

```ts
const ETH_MONTHS = [
function toEthiopian(date: Date)
function formatDual(date: Date): string
```

**`frontend/src/utils/eat.ts`**\
Copy of the backend time code.

```ts
function startOfDayEAT(date: Date): Date
const todayInEAT = (now = new Date()) => startOfDayEAT(now);
const isOverdue = (dueDate: Date, now = new Date())
function eatParts(date: Date)
```

# Appendix: build history and problems met

| Commit | What it did |
|---|---|
| `3ce381b` | Initial project setup |
| `10ca745` | refactor: finalize eight-module project structure |
| `3883062` | chore: set up backend, frontend and database |
| `8da0603` | chore(shared): validate environment variables at startup |
| `03bf202` | feat(shared): add foundation database models and migration |
| `a1eec1d` | feat(shared): add error handling, responses, pagination and request validation |
| `9313955` | feat(shared): add authentication, permission and project guards, and audit log |
| `04d0909` | feat(shared): add money, dual calendar and calculation helpers with tests |
| `f3a0e93` | feat(shared): add enums, notifications, file storage and scheduler |
| `cfeabd5` | feat(shared): add role permission mapping from RDD Table 3.7 |
| `bd72771` | fix(shared): let organization-level roles pass the project guard |
| `f2e4a9a` | feat(shared): add seed data with Argon2id password hashing |
| `d5c7708` | test(shared): add security integration tests |
| `fddc861` | ci: check backend and frontend on pull requests |
| `42de4af` | feat(shared): add design tokens, fonts and typography |
| `5b3ec96` | feat(shared): add API client, pagination and dual calendar to frontend |
| `ade1a42` | feat(shared): add Button, StatusChip and EmptyState |
| `39c07b3` | feat(shared): add modal, form field and data table |
| `5dc5be8` | feat(shared): add role-aware sidebar, header and routes |
| `11e7f51` | feat(shared): add KPI card, notice banner and drawer |
| `53075b3` | feat(shared): add toast messages and component preview page |
| `3ea86ba` | feat(shared): add page header, filters and warning card |
| `fc2995a` | test(shared): add frontend component tests and run them in CI |

| Problem met | What solved it |
|---|---|
| `git pull` or `git push` fails: cannot connect to github.com | Run it again; try another network |
| Local `develop` old: empty compose file, no `package.json` | Pull before creating a branch |
| Pull blocked by an untracked `package-lock.json` | Move that file aside, then pull |
| Frontend opens on port 5174 | An old dev server holds 5173; stop it (the backend only allows 5173) |
| Long pasted blocks look jumbled in the terminal | Run the type-check or build to confirm the file is complete |
| Vite warning about the backend test config | Renamed to `vitest.config.mts` |
| Project guard blocked Finance and other company-wide roles | Fixed: organization-level permissions pass the guard |