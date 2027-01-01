---
title: "Identity and Access (Phase 1): Implementation Summary and Developer Handover"
subtitle: "Construction Workforce and Project Management System · Developer A (Gashaw) · branch feature/identity-routes-stubs · 1 January 2027"
---

**Scope:** organizations, login, users, fixed roles, project membership, settings, audit log and password recovery. No Phase 2 or later business module is built.

> **Evidence note.** Test results come from the author's machine. The author reports the browser checks as done. CI has not yet run on this work. The code is the source of truth where this document differs from it.

# 1. Verification

| Check | Result |
|---|---|
| Backend tests | 98 of 98 passed |
| Frontend tests | 21 of 21 passed |
| Backend typecheck; frontend lint and build | Clean |
| Browser (author) | Feature checklist done; temporary password and local email reset seen working |
| CI on the pull request | **Not yet run** |

# 2. What is built

| Area | Features |
|---|---|
| Organizations | Registration with first administrator; verify, reject, request information; resubmission; profile; unverified companies blocked |
| Login | Email or username, refresh, logout, account lock, rate limits |
| Passwords | Change, emailed reset link, administrator temporary password, forced change |
| Users and roles | Create, search, update, deactivate, reactivate, assign fixed roles |
| Project members | Assign and remove, responsibilities, one Project Manager |
| Settings and audit | Organization and platform settings; activity log and record history |
| Screens | Sign in, register, forgot and reset password, forced change, Users & Roles, Organizations, Organization, Project Members, Settings, Audit Log, My profile |

# 3. Approved decisions (Team Lead)

| Topic | Decision |
|---|---|
| Roles | Eight fixed roles. No role creation or permission editing. Only the Platform Administrator has authority over permissions |
| Members (Q-13) | Organization Administrator and Contractor Manager assign members |
| Settings (Q-15) | Platform Administrator: platform login settings. Organization Administrator: own company's settings only |
| Categories (Q-16) | Deferred to the modules that use them. TC-07 is partial, not passed |
| Passwords (Q-17) | Username or email login; 24-hour temporary passwords; forced change |

# 4. Setup after pulling

```bash
docker compose up -d                   # database and local mail
docker compose up -d --wait db-test    # required for backend tests
cd backend && npm ci
npx prisma migrate deploy && npx prisma generate
npm run prisma:seed                    # demo data, development only
npm run dev                            # http://localhost:5000
cd ../frontend && npm ci && npm run dev   # second terminal, port 5173
```

Add `SMTP_URL=smtp://localhost:1025` to `backend/.env` and read reset emails at http://localhost:8025. `PASSWORD_RESET_LOG_LINK` no longer exists.

Demo accounts: `platform.admin@demo.test`, and `oa`, `cm`, `pm`, `ss`, `wc`, `po`, `fo` followed by `.a@demo.test` or `.b@demo.test`. Password: your `SEED_PASSWORD`.

Production: `npx prisma migrate deploy`, then `npm run seed:reference` with `PLATFORM_ADMIN_EMAIL` and `PLATFORM_ADMIN_PASSWORD` for the first run only. Never run the demo seed there.

# 5. For Yared and Mikyas: using Phase 1 in your module

**Route order:** `requirePermission`, `projectGuard`, `validate`, handler. Login, user loading, the temporary-password block and the organization check already run. Add your router in `backend/src/routes.ts`.

- Filter by `req.ctx.organizationId`. Never accept it from the client.
- `projectGuard` protects only routes with `:projectId`. Lists must filter by membership themselves.
- `PM` and `SS` need project membership. `CM`, `WC`, `PO` and `FO` reach any project of their company, within their permissions.
- **`user.email` can now be `null`.** Handle it wherever you show or use it.
- **Before setting a project to `IN_PROGRESS`**, call `assertProjectHasManager`. Nothing enforces this until you do.

| Function (pass a transaction client) | Use |
|---|---|
| `addMember(tx, {organizationId, projectId, userId, actorId, requestId, responsibilities})` | Assign a user to a project |
| `removeMember(tx, {..., responsibility})` | Remove a member or one responsibility |
| `assertProjectHasManager(tx, organizationId, projectId)` | Check before starting a project |
| `recordAudit(tx, entry)` | Audit an important change in the same transaction |
| `notify(tx, {organizationId, userId, type, title, message, link})` | In-app notification |

`onProjectEvent` is a stub that does nothing yet.

**Frontend:** use `useAuth` and `usePermission`; add a menu item in `layouts/navConfig.ts` and your page to `PAGES` in `App.tsx`; call the server through `api`.

**Tests:** use `tests/fixtures`. Add any new table that `resetDatabase()` would not clear. Never edit an applied migration.

# 6. API (base /api/v1)

| Endpoint | Access |
|---|---|
| POST /auth/login `{identifier, password}`, /auth/refresh, /auth/logout, /auth/password-reset | Public |
| POST /organizations | Public registration |
| GET, PATCH /me | Signed in |
| GET /organizations; POST /organizations/:id/verification | platform.organizations.verify |
| GET /organizations/:id | Own company, or Platform Administrator |
| PATCH /organizations/:id | organization.profile.manage |
| GET, POST /users; PATCH /users/:id; POST /users/:id/roles; GET /roles | users.manage |
| POST /users/:id/temporary-password `{identityCheck, adminPassword}` | users.manage, same company, not yourself |
| GET, POST, DELETE /projects/:projectId/members; GET /project-options, /user-options | projects.members.manage |
| GET, PUT /settings | settings.manage or platform.settings.manage |
| GET /audit-logs; GET /records/:type/:id/history | audit.view |

New error codes: 401 `INVALID_CREDENTIALS`, 401 `TEMPORARY_PASSWORD_EXPIRED`, 403 `PASSWORD_CHANGE_REQUIRED`, 423 `ACCOUNT_LOCKED`, 429 `TOO_MANY_REQUESTS`.

# 7. Security behaviour

- Argon2id password hashes; HTTP-only, SameSite cookies, Secure in production.
- Lock after 5 wrong passwords for 15 minutes (configurable).
- Reset links work once and last 30 minutes. Temporary passwords last 24 hours.
- A password reset or change ends all sessions.
- Audit rows cannot be updated or deleted.

# 8. Database changes since Phase 0

Migrations: `phase1_identity`, `token_version`, `role_scope`, `project_responsibilities`, `shortage_window`, `password_recovery`.

Main changes: refresh and reset token tables; lock expiry and token version; project responsibilities; `users.username`, `mustChangePassword`, `tempPasswordExpiresAt`; `users.email` optional.

Permission changes: `roles.manage` moved from OA to PA; CM gained `projects.members.manage`.

# 9. Not done and known limits

| Item | Note |
|---|---|
| Project selector in the header | In the Phase 1 task list; not built |
| TC-01 to TC-09 actual results | Not yet written into the RAD/RDD |
| TC-07 | Partial: list value deferred; threshold effect on evaluation comes in Phase 5 |
| Real email delivery | Needs a production SMTP account |
| Existing users | Usernames and emails cannot yet be added or changed |
| Sole administrator without email | Cannot recover the account alone |
| Account lock | The "locked" reply can reveal that an account exists |
| Dependencies | 4 high npm audit warnings, not reviewed |
| Layout | Cross-browser and phone checks not recorded |