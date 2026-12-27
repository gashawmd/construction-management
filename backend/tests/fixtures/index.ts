import jwt from "jsonwebtoken";
import { prisma } from "../../src/shared/database/prisma";
import { env } from "../../src/config/env";

export async function resetDatabase() {
  if (!new URL(env.DATABASE_URL).pathname.includes("test")) {
    throw new Error("Refusing to clear a database whose name has no 'test'");
  }
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE audit_logs, notifications, settings, project_members,
    projects, user_roles, role_permissions, permissions, roles, users, "Organization" CASCADE`);
}

export const createOrganization = (name: string) =>
  prisma.organization.create({ data: { name, status: "VERIFIED" } });

export async function createUser(
  organizationId: string,
  roleCode: string,
  permissions: string[] = [],
  scope: "PLATFORM" | "ORGANIZATION" = "ORGANIZATION",
) {
  const role = await prisma.role.upsert({
    where: { code: roleCode },
    update: {},
    create: { code: roleCode, name: roleCode, scope },
  });
  for (const key of permissions) {
    const p = await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
      update: {},
      create: { roleId: role.id, permissionId: p.id },
    });
  }
  return prisma.user.create({
    data: {
      organizationId,
      email: `${crypto.randomUUID()}@test.local`,
      fullName: roleCode,
      passwordHash: "not-used",
      roles: { create: { roleId: role.id } },
    },
  });
}

export const bearer = (userId: string) =>
  `Bearer ${jwt.sign({ sub: userId, ver: 0 }, env.JWT_ACCESS_SECRET, { expiresIn: "5m" })}`;
