import argon2 from "argon2";
import type { RequestContext } from "../../middleware/types";
import { recordAudit } from "../audit/auditRecorder";
import { prisma } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { toSkipTake } from "../utils/pagination";
import { DEFAULT_SETTINGS } from "./defaultSettings";
import * as repo from "./organization.repository";
import type { ListQuery, RegisterBody, UpdateBody, VerificationBody } from "./organization.schemas";

const notFound = () => Errors.notFound("Organization");
const entry = (ctx: { userId: string }, id: string, action: string, requestId: string) => ({
  organizationId: id,
  userId: ctx.userId,
  action,
  entityType: "Organization",
  entityId: id,
  requestId,
});

export async function register({ admin, ...profile }: RegisterBody, requestId: string) {
  const passwordHash = await argon2.hash(admin.password);
  return prisma.$transaction(async (tx) => {
    const role = await tx.role.findUniqueOrThrow({ where: { code: "OA" } });
    const organization = await tx.organization.create({ data: profile });
    const user = await tx.user.create({
      data: {
        organizationId: organization.id,
        email: admin.email,
        username: admin.username,
        fullName: admin.fullName,
        passwordHash,
        roles: { create: { roleId: role.id } },
      },
    });
    await tx.setting.createMany({
      data: Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({
        organizationId: organization.id,
        key,
        value,
      })),
    });
    await recordAudit(tx, entry({ userId: user.id }, organization.id, "organization.register", requestId));
    return { id: organization.id, status: organization.status };
  });
}

export async function list(query: ListQuery) {
  const [field, direction] = query.sort.split(":");
  return repo.listOrganizations(prisma, { status: query.status }, { [field]: direction }, toSkipTake(query));
}

export async function getOne(id: string, ctx: RequestContext) {
  if (id !== ctx.organizationId && !ctx.permissions.has("platform.organizations.verify")) throw notFound();
  const organization = await repo.findOrganization(prisma, id);
  if (!organization) throw notFound();
  return organization;
}

export async function update(id: string, ctx: RequestContext, body: UpdateBody, requestId: string) {
  if (id !== ctx.organizationId) throw notFound();
  return prisma.$transaction(async (tx) => {
    const before = await repo.findOrganization(tx, id);
    if (!before) throw notFound();
    const after = await repo.updateOrganization(tx, id, body);
    const { name, location, phone, email } = before;
    const { count } = await repo.resubmitOrganization(tx, id);
    await recordAudit(tx, {
      ...entry(ctx, id, "organization.update", requestId),
      before: { name, location, phone, email, status: before.status },
      after: count ? { ...body, status: "PENDING" } : body,
    });
    return count ? { ...after, status: "PENDING" as const } : after;
  });
}

export async function decide(id: string, ctx: RequestContext, body: VerificationBody, requestId: string) {
  return prisma.$transaction(async (tx) => {
    const before = await repo.findOrganization(tx, id);
    if (!before) throw notFound();
    const statusReason = body.decision === "VERIFIED" ? null : body.reason!;
    const { count } = await repo.decideOrganization(tx, id, { status: body.decision, statusReason });
    if (count !== 1) throw Errors.conflict("This organization has already been decided");
    await recordAudit(tx, {
      ...entry(ctx, id, "organization.verification", requestId),
      before: { status: before.status },
      after: { status: body.decision, reason: statusReason },
    });
    return { id, status: body.decision, statusReason };
  });
}
