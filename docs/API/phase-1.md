# Phase 1: decisions, API and permissions

## Team lead decisions
- Eight fixed roles. No role creation or permission editing.
- One account per person, with any number of the seven organizational roles.
- Organization has location, phone, email and statusReason.
- A password reset clears the temporary lock, but never reactivates a deactivated account.
- A password change or reset ends all sessions and access tokens at once.
- Development reset links are opt-in and refused in production. Email delivery: open.
- GET /organizations is for the Platform Administrator only.
- An update after "information requested" returns the organization to Pending.

## API (base path /api/v1)
| Endpoint | Access |
| --- | --- |
| POST /auth/login, /auth/refresh, /auth/logout, /auth/password-reset | Public (cookie for refresh and logout) |
| POST /organizations | Public registration |
| GET, PATCH /me | Signed in |
| GET /organizations (status, sort, page, pageSize) | platform.organizations.verify |
| GET /organizations/:id | Own organization, or platform.organizations.verify |
| PATCH /organizations/:id | Own organization, organization.profile.manage |
| POST /organizations/:id/verification | platform.organizations.verify |
| GET, POST /users; PATCH /users/:id | users.manage |
| POST /users/:id/roles (add, remove) | users.manage |
| GET /roles | users.manage |

## Status codes
- 423: the account is temporarily locked after repeated failed logins.
- 429: too many requests from one address; try again later.

## Permission matrix change (add to RDD Table 3.7)
| Permission | Roles |
| --- | --- |
| organization.profile.manage | Organization Administrator |

## Approved differences from the Blueprint
- Token tables have no organizationId: tokens belong to users, including the Platform Administrator.
- Platform-wide settings have no organization and are kept separate from organization settings.
- Status codes 423 and 429 are used in addition to the Blueprint's list.

## To do
- Add the Phase 1 endpoints, including GET /organizations, to RDD Table 4.2.

## Awaiting approval
- Token tables have no updatedAt column.

## Roles and project access
- Role scope is PLATFORM or ORGANIZATION.
- PM and SS reach only projects where they are members.
- CM, WC, PO and FO reach any project of their organization, for their own permissions.
- Assigning a role never adds a project membership.

## Additional Phase 1 business rule
Every organization keeps at least one active Organization Administrator. Removing that role
from, or deactivating, the last one returns 409. A temporary login lock still counts as active.

## Project members (Q-13, approved by Team Lead)
- GET, POST, DELETE /projects/:projectId/members: projects.members.manage (OA and CM).
- One membership per user and project. Responsibilities: PROJECT_MANAGER, SITE_SUPERVISOR. They grant no permission.
- POST {userId, responsibilities}: adds the member, or adds responsibilities to an existing one.
- Naming a new PROJECT_MANAGER replaces the previous one.
- DELETE ?userId= removes the member; add &responsibility= to remove one responsibility.
- An IN_PROGRESS project cannot lose its manager (409), including by deactivation or role removal.
- Assigned users are notified.

### Approved business rule: valid Project Manager (Team Lead)
- A valid Project Manager is an active user of the same organization holding the PM system role.
- A project has only one designated Project Manager, who may also hold other responsibilities.
- Before setting a project to IN_PROGRESS, the projects module calls
  assertProjectHasManager(tx, organizationId, projectId). Pending: that transition is not built yet.

## Test adaptations
- TC-01 opens a home page. TC-07 refuses invalid settings. TC-09 audits organization verification.

## Project selector (added by team lead)
- GET /project-options (search, sort, page, pageSize) returns project id and name only.
- Needs projects.members.manage; own organization only; no projects.view required or granted.
- Membership alone grants no permission.
- Add this endpoint to RDD Table 4.2.

## Settings and audit
- GET, PUT /settings: settings.manage (organization) or platform.settings.manage (platform login settings).
- GET /audit-logs (userId, action, entityType, entityId, from, to): audit.view.
- GET /records/:type/:id/history: audit.view; 404 outside the caller's scope.
- The Platform Administrator sees platform and organization records only.

## Production setup
1. npx prisma migrate deploy
2. npm run seed:reference, with PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD set for the first run only.
Never run prisma:seed in production: it creates demo accounts.
The command needs the development dependencies (tsx).

## Team-lead-approved decisions not specified in the requirements
- First Platform Administrator: created once by `npm run seed:reference` from the
  PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD environment variables. Nothing happens if one
  exists. Remove the variables after the first run.
- Settings defaults: shortage window 14 days (BR-42), delayed variance -20 (BR-45, the rule itself
  is Phase 5), unpaid break 1 hour (BR-35).
- TC-07 list value: deferred, see Q-16 below.

## User selector and suspension (Team Lead approved)
- GET /user-options (search, page, pageSize): id, name and roles of active users of the caller's
  organization; needs projects.members.manage and does not grant users.manage.
- SUSPENDED stays as a status. There is no suspend action until authority and process are approved.

## Settings scope (Q-15, Team Lead approved, 29 December 2026)
- Platform Administrator: platform-wide login security settings only.
- Organization Administrator: own organization's thresholds, working hours, reminder days and login rules.
- No access to another organization's settings.

## Categories (Q-16, Team Lead approved, 29 December 2026)
- Editable category lists (FREQ-97) are deferred to the modules that use them.
- TC-07 is partial: the list-value part is deferred, not passed.

## Fixed roles (Team Lead approved, 29 December 2026)
- Eight fixed roles; GET /roles lists them, POST /users/:id/roles assigns or removes them.
- No role creation or permission editing. Only the Platform Administrator has authority over permissions.

## Password recovery (Q-17, Team Lead approved, 29 December 2026)
- POST /auth/login {identifier, password}: email or username.
- POST /users {fullName, email?, username?, roles}: returns a temporary password once.
- POST /users/:id/temporary-password {identityCheck, adminPassword}: users.manage, same company, not yourself.
- Temporary passwords last 24 hours. Until changed: 403 PASSWORD_CHANGE_REQUIRED. Expired: 401 TEMPORARY_PASSWORD_EXPIRED.
- Reset emails need SMTP_URL. Local mailbox: docker compose up -d mail, http://localhost:8025.
