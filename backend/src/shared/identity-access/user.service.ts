import argon2 from "argon2";
import type { RequestContext } from "../../middleware/types";
import { recordAudit } from "../audit/auditRecorder";
import { prisma, type Db } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { toSkipTake } from "../utils/pagination";
import { assertNotActiveManager } from "./memberService";
import * as repo from "./user.repository";
import { generateTemporaryPassword, temporaryExpiry } from "./loginId";
import type { CreateUserBody, RoleChangeBody, RoleListQuery, UpdateUserBody, UserListQuery } from "./user.schemas";

// Organization comes from the signed-in user, never from the request.
const orgOf = (ctx: RequestContext) => {
  if (!ctx.organizationId) throw Errors.forbidden();
  return ctx.organizationId;
};

async function mustFind(db: Db, organizationId: string, id: string) {
  const user = await repo.findUser(db, organizationId, id);
  if (!user) throw Errors.notFound("User");
  return user;
}

async function keepOneAdmin(db: Db, organizationId: string, user: { id: string; status: string; roles: string[] }) {
  if (user.status !== "ACTIVE" || !user.roles.includes("OA")) return;
  if ((await repo.countOtherActiveAdmins(db, organizationId, user.id)) === 0) {
    throw Errors.conflict("The organization needs at least one active Organization Administrator");
  }
}

const entry = (ctx: RequestContext, id: string, action: string, requestId: string) => ({
  organizationId: ctx.organizationId,
  userId: ctx.userId,
  action,
  entityType: "User",
  entityId: id,
  requestId,
});

export function list(ctx: RequestContext, query: UserListQuery) {
  const { search, status, role, sort } = query;
  const [field, direction] = sort.split(":");
  const contains = search ? { contains: search, mode: "insensitive" as const } : undefined;
  return repo.listUsers(
    prisma,
    {
      organizationId: orgOf(ctx),
      status,
      roles: role ? { some: { role: { code: role } } } : undefined,
      OR: contains ? [{ fullName: contains }, { email: contains }, { username: contains }] : undefined,
    },
    { [field]: direction },
    toSkipTake(query),
  );
}

export function listRoles(query: RoleListQuery) {
  const [field, direction] = query.sort.split(":");
  return repo.listRoles(
    prisma,
    { scope: { not: "PLATFORM" }, name: query.search ? { contains: query.search, mode: "insensitive" } : undefined },
    { [field]: direction },
    toSkipTake(query),
  );
}

export async function create(ctx: RequestContext, body: CreateUserBody, requestId: string) {
  const organizationId = orgOf(ctx);
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await argon2.hash(temporaryPassword);
  const expiresAt = temporaryExpiry();
  return prisma.$transaction(async (tx) => {
    const roles = await repo.findRoleIds(tx, body.roles);
    const { id } = await tx.user.create({
      data: {
        organizationId,
        email: body.email,
        username: body.username,
        mustChangePassword: true,
        tempPasswordExpiresAt: expiresAt,
        fullName: body.fullName,
        passwordHash,
        roles: { create: roles.map((r) => ({ roleId: r.id })) },
      },
    });
    const user = await mustFind(tx, organizationId, id);
    await recordAudit(tx, { ...entry(ctx, id, "user.create", requestId), after: { email: user.email, username: user.username, roles: user.roles } });
    return { ...user, temporaryPassword, temporaryPasswordExpiresAt: expiresAt };
  });
}

export async function update(ctx: RequestContext, id: string, body: UpdateUserBody, requestId: string) {
  const organizationId = orgOf(ctx);
  return prisma.$transaction(async (tx) => {
    await repo.lockOrganization(tx, organizationId);
    const before = await mustFind(tx, organizationId, id);
    if (body.status === "INACTIVE") {
      await keepOneAdmin(tx, organizationId, before);
      await assertNotActiveManager(tx, id);
    }
    await tx.user.update({
      where: { id },
      // Deactivating ends every session, also after a later reactivation.
      data: { ...body, tokenVersion: body.status === "INACTIVE" ? { increment: 1 } : undefined },
    });
    await recordAudit(tx, {
      ...entry(ctx, id, "user.update", requestId),
      before: { fullName: before.fullName, status: before.status },
      after: body,
    });
    return mustFind(tx, organizationId, id);
  });
}

export async function changeRoles(ctx: RequestContext, id: string, body: RoleChangeBody, requestId: string) {
  const organizationId = orgOf(ctx);
  return prisma.$transaction(async (tx) => {
    await repo.lockOrganization(tx, organizationId);
    const before = await mustFind(tx, organizationId, id);
    if (body.remove.includes("OA")) await keepOneAdmin(tx, organizationId, before);
    if (body.remove.includes("PM")) await assertNotActiveManager(tx, id);
    const roles = await repo.findRoleIds(tx, body.add);
    await tx.userRole.createMany({ data: roles.map((r) => ({ userId: id, roleId: r.id })), skipDuplicates: true });
    await tx.userRole.deleteMany({ where: { userId: id, role: { code: { in: body.remove } } } });
    const after = await mustFind(tx, organizationId, id);
    await recordAudit(tx, {
      ...entry(ctx, id, "user.roles.update", requestId),
      before: { roles: before.roles },
      after: { roles: after.roles },
    });
    return after;
  });
}
