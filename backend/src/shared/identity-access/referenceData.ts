import type { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { z } from "zod";
import { recordAudit } from "../audit/auditRecorder";
import { PERMISSIONS } from "./permissions";
import { ROLES } from "./roles";

// Permissions and roles every installation needs. Safe to run again.
export async function seedReferenceData(prisma: PrismaClient) {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  for (const [code, def] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({
      where: { code },
      update: { name: def.name, scope: def.scope },
      create: { code, name: def.name, scope: def.scope },
    });
    const permissions = await prisma.permission.findMany({ where: { key: { in: def.permissions } } });
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
      prisma.rolePermission.createMany({ data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })) }),
    ]);
  }
}

// Creates the first Platform Administrator only. Returns false if one already exists.
export async function createFirstPlatformAdmin(prisma: PrismaClient, email: string, password: string) {
  if (await prisma.user.count({ where: { roles: { some: { role: { code: "PA" } } } } })) return false;

  const address = z.email().parse(email.trim().toLowerCase());
  if (password.length < 8) throw new Error("The password needs at least 8 characters");
  const passwordHash = await argon2.hash(password);

  await prisma.$transaction(async (tx) => {
    const role = await tx.role.findUniqueOrThrow({ where: { code: "PA" } });
    const user = await tx.user.create({
      data: { email: address, fullName: "Platform Administrator", passwordHash, roles: { create: { roleId: role.id } } },
    });
    await recordAudit(tx, {
      organizationId: null,
      userId: user.id,
      action: "platform.admin.create",
      entityType: "User",
      entityId: user.id,
    });
  });
  return true;
}
