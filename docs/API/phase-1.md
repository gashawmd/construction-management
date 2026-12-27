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

## Project members
- GET, POST, DELETE /projects/:projectId/members need projects.members.manage (Organization Administrator).
- DELETE takes the user as ?userId=.
- Any active user of the same organization can be added.
- Who else may assign members: awaiting the advisor.

## Project selector (added by team lead)
- GET /project-options (search, sort, page, pageSize) returns project id and name only.
- Needs projects.members.manage; own organization only; no projects.view required or granted.
- Membership alone grants no permission.
- Add this endpoint to RDD Table 4.2.
