import "dotenv/config";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";
import { PERMISSIONS } from "../src/shared/identity-access/permissions";
import { ROLES } from "../src/shared/identity-access/roles";

const prisma = new PrismaClient();

const SETTINGS = {
  "variance.atRisk": -10,
  "price.alertPercent": 10,
  "budget.alertPercent": 80,
  "shortage.windowDays": 7,
  "workday.normalHours": 8,
  "reminder.days": 3,
  "auth.maxFailedLogins": 5,
};

async function user(email: string, fullName: string, roleCode: string, organizationId: string | null, passwordHash: string) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
  const u = await prisma.user.upsert({
    where: { email },
    update: { fullName },
    create: { email, fullName, organizationId, passwordHash },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: u.id, roleId: role.id } },
    update: {},
    create: { userId: u.id, roleId: role.id },
  });
  return u;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seed must not run in production");
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set SEED_PASSWORD (8+ characters) in backend/.env");
  const passwordHash = await argon2.hash(password); // Argon2id by default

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
      prisma.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
      }),
    ]);
  }

  await user("platform.admin@demo.test", "Platform Admin", "PA", null, passwordHash);

  for (const letter of ["a", "b"]) {
    const id = `00000000-0000-4000-8000-00000000000${letter}`;
    const name = `Demo Contractor ${letter.toUpperCase()}`;
    await prisma.organization.upsert({
      where: { id },
      update: { name },
      create: { id, name, status: "VERIFIED" },
    });

    const project = await prisma.project.upsert({
      where: { organizationId_code: { organizationId: id, code: "PRJ-001" } },
      update: {},
      create: { organizationId: id, code: "PRJ-001", name: `${name} Demo Project` },
    });

    for (const [code, def] of Object.entries(ROLES)) {
      if (code === "PA") continue;
      const u = await user(`${code.toLowerCase()}.${letter}@demo.test`, `${def.name} ${letter.toUpperCase()}`, code, id, passwordHash);
      if (def.scope === "PROJECT") {
        await prisma.projectMember.upsert({
          where: { projectId_userId: { projectId: project.id, userId: u.id } },
          update: {},
          create: { projectId: project.id, userId: u.id, organizationId: id },
        });
      }
    }

    for (const [key, value] of Object.entries(SETTINGS)) {
      await prisma.setting.upsert({
        where: { organizationId_key: { organizationId: id, key } },
        update: {}, // keep values changed by users
        create: { organizationId: id, key, value },
      });
    }
  }
  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
